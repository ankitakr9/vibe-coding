package com.officevpn.network;

import com.officevpn.model.VpnPacket;
import com.officevpn.security.EncryptionUtil;

import javax.crypto.SecretKey;
import java.io.DataInputStream;
import java.io.DataOutputStream;
import java.io.EOFException;
import java.io.IOException;
import java.net.Socket;
import java.net.SocketException;
import java.security.GeneralSecurityException;
import java.security.PublicKey;
import java.util.Arrays;
import java.util.List;
import java.util.function.Consumer;

/**
 * Core Java Socket client performing the RSA-2048 + AES-256-GCM handshake
 * and maintaining a background listener thread for encrypted office traffic.
 */
public class VpnClient {
    public record IncomingMessage(String sender, String target, String plaintext, String ivBase64, String ciphertextBase64, String digestHex) {
    }

    public record ConnectionInfo(String virtualIp, String fullName, String cipherSuite) {
    }

    private Socket socket;
    private DataInputStream in;
    private DataOutputStream out;
    private SecretKey sessionKey;
    private String username;
    private volatile boolean connected = false;

    private Consumer<IncomingMessage> onMessage = msg -> { };
    private Consumer<List<String>> onPeersUpdated = peers -> { };
    private Consumer<String> onWirePacket = frame -> { };
    private Consumer<String> onDisconnected = reason -> { };

    public void setOnMessage(Consumer<IncomingMessage> onMessage) {
        this.onMessage = onMessage;
    }

    public void setOnPeersUpdated(Consumer<List<String>> onPeersUpdated) {
        this.onPeersUpdated = onPeersUpdated;
    }

    public void setOnWirePacket(Consumer<String> onWirePacket) {
        this.onWirePacket = onWirePacket;
    }

    public void setOnDisconnected(Consumer<String> onDisconnected) {
        this.onDisconnected = onDisconnected;
    }

    public boolean isConnected() {
        return connected;
    }

    public ConnectionInfo connect(String host, int port, String username, String password)
            throws IOException, GeneralSecurityException {
        this.username = username;
        socket = new Socket(host, port);
        socket.setTcpNoDelay(true);
        in = new DataInputStream(socket.getInputStream());
        out = new DataOutputStream(socket.getOutputStream());

        // Step 1: Receive Server RSA-2048 public key
        VpnPacket hello = readRaw();
        if (!"SERVER_HELLO".equals(hello.getType())) {
            closeQuietly();
            throw new IOException("Expected SERVER_HELLO from VPN server");
        }
        PublicKey serverPublicKey = EncryptionUtil.decodePublicKey(hello.getPayloadBase64());

        // Step 2: Generate fresh AES-256 session key and send RSA-wrapped key
        sessionKey = EncryptionUtil.generateAesSessionKey();
        String wrappedKey = EncryptionUtil.wrapAesKey(sessionKey, serverPublicKey);
        sendRaw(new VpnPacket("KEY_EXCHANGE", username, "SERVER", "", wrappedKey, "", System.currentTimeMillis()));

        // Step 3: Receive encrypted AUTH_CHALLENGE
        VpnPacket challenge = readRaw();
        if (!"AUTH_CHALLENGE".equals(challenge.getType())) {
            closeQuietly();
            throw new IOException("Expected AUTH_CHALLENGE from VPN server");
        }
        EncryptionUtil.decryptAesGcm(challenge.getIvBase64(), challenge.getPayloadBase64(), sessionKey);

        // Step 4: Send encrypted login credentials
        sendEncrypted("LOGIN", username, "SERVER", username + "\n" + password);

        // Step 5: Process server auth response
        VpnPacket authResponse = readRaw();
        String responseText = EncryptionUtil.decryptAesGcm(
                authResponse.getIvBase64(),
                authResponse.getPayloadBase64(),
                sessionKey
        );
        if (!"AUTH_OK".equals(authResponse.getType())) {
            closeQuietly();
            throw new SecurityException(responseText);
        }

        connected = true;
        String[] parts = responseText.split("\\|", 3);
        ConnectionInfo info = new ConnectionInfo(
                parts.length > 0 ? parts[0] : "10.8.0.x",
                parts.length > 1 ? parts[1] : username,
                parts.length > 2 ? parts[2] : VpnServer.CIPHER_SUITE
        );

        startListenerThread();
        return info;
    }

    public void sendMessage(String target, String plaintext) throws GeneralSecurityException, IOException {
        if (!connected) {
            throw new IOException("VPN tunnel is not connected");
        }
        sendEncrypted("MSG", username, target, plaintext);
    }

    public void disconnect() {
        if (!connected) {
            return;
        }
        connected = false;
        try {
            sendEncrypted("LOGOUT", username, "SERVER", "BYE");
        } catch (Exception ignored) {
        }
        closeQuietly();
    }

    private void startListenerThread() {
        Thread listener = new Thread(() -> {
            String reason = "Connection closed";
            try {
                while (connected) {
                    VpnPacket packet = readRaw();
                    String plaintext = EncryptionUtil.decryptAesGcm(
                            packet.getIvBase64(),
                            packet.getPayloadBase64(),
                            sessionKey
                    );
                    switch (packet.getType()) {
                        case "MSG" -> onMessage.accept(new IncomingMessage(
                                packet.getSender(), packet.getTarget(), plaintext,
                                packet.getIvBase64(), packet.getPayloadBase64(), packet.getDigestHex()
                        ));
                        case "SYSTEM" -> onMessage.accept(new IncomingMessage(
                                "SERVER", username, plaintext,
                                packet.getIvBase64(), packet.getPayloadBase64(), packet.getDigestHex()
                        ));
                        case "PEERS" -> {
                            List<String> list = plaintext.isBlank()
                                    ? List.of()
                                    : Arrays.asList(plaintext.split(","));
                            onPeersUpdated.accept(list);
                        }
                        case "KICKED" -> {
                            reason = "Disconnected by admin: " + plaintext;
                            connected = false;
                        }
                        default -> {
                        }
                    }
                }
            } catch (EOFException | SocketException ex) {
                if (connected) {
                    reason = "VPN server closed the connection.";
                }
            } catch (Exception ex) {
                if (connected) {
                    reason = "Tunnel error: " + ex.getMessage();
                }
            } finally {
                connected = false;
                closeQuietly();
                onDisconnected.accept(reason);
            }
        }, "vpn-client-listener");
        listener.setDaemon(true);
        listener.start();
    }

    private synchronized void sendRaw(VpnPacket packet) throws IOException {
        String frame = packet.encode();
        onWirePacket.accept("OUT -> " + packet.getType() + " | iv=" + shorten(packet.getIvBase64())
                + " | cipher=" + shorten(packet.getPayloadBase64()));
        out.writeUTF(frame);
        out.flush();
    }

    private VpnPacket readRaw() throws IOException {
        String frame = in.readUTF();
        VpnPacket packet = VpnPacket.decode(frame);
        onWirePacket.accept("IN  <- " + packet.getType() + " | iv=" + shorten(packet.getIvBase64())
                + " | cipher=" + shorten(packet.getPayloadBase64()));
        return packet;
    }

    private void sendEncrypted(String type, String sender, String target, String plaintext)
            throws GeneralSecurityException, IOException {
        EncryptionUtil.EncryptedPayload enc = EncryptionUtil.encryptAesGcm(plaintext, sessionKey);
        VpnPacket packet = new VpnPacket(
                type, sender, target,
                enc.ivBase64(), enc.ciphertextBase64(), enc.sha256DigestHex(),
                System.currentTimeMillis()
        );
        sendRaw(packet);
    }

    private static String shorten(String value) {
        if (value == null || value.isEmpty()) {
            return "(handshake)";
        }
        return value.length() > 36 ? value.substring(0, 36) + "..." : value;
    }

    private void closeQuietly() {
        try {
            if (socket != null && !socket.isClosed()) {
                socket.close();
            }
        } catch (IOException ignored) {
        }
    }
}
