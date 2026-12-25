package com.officevpn.model;

import java.nio.charset.StandardCharsets;
import java.util.Base64;

/**
 * Text-safe wire frame transmitted over Java Socket DataOutputStream / DataInputStream.
 * Avoids unsafe Java ObjectInputStream deserialization.
 *
 * Frame layout (pipe-delimited, Base64-encoded fields):
 *   TYPE|SENDER|TARGET|IV_B64|PAYLOAD_B64|SHA256_HEX|TIMESTAMP_MS
 */
public class VpnPacket {
    private final String type;
    private final String sender;
    private final String target;
    private final String ivBase64;
    private final String payloadBase64;
    private final String digestHex;
    private final long timestamp;

    public VpnPacket(String type, String sender, String target,
                     String ivBase64, String payloadBase64,
                     String digestHex, long timestamp) {
        this.type = sanitize(type);
        this.sender = sanitize(sender);
        this.target = sanitize(target);
        this.ivBase64 = sanitize(ivBase64);
        this.payloadBase64 = sanitize(payloadBase64);
        this.digestHex = sanitize(digestHex);
        this.timestamp = timestamp;
    }

    private static String sanitize(String value) {
        return value == null ? "" : value.replace("|", "");
    }

    public String encode() {
        return String.join("|",
                type,
                encodeField(sender),
                encodeField(target),
                ivBase64,
                payloadBase64,
                digestHex,
                String.valueOf(timestamp)
        );
    }

    public static VpnPacket decode(String rawFrame) {
        String[] parts = rawFrame.split("\\|", -1);
        if (parts.length != 7) {
            throw new IllegalArgumentException("Malformed VPN wire frame (expected 7 fields, got " + parts.length + ")");
        }
        return new VpnPacket(
                parts[0],
                decodeField(parts[1]),
                decodeField(parts[2]),
                parts[3],
                parts[4],
                parts[5],
                Long.parseLong(parts[6])
        );
    }

    private static String encodeField(String value) {
        return Base64.getEncoder().encodeToString(value.getBytes(StandardCharsets.UTF_8));
    }

    private static String decodeField(String encoded) {
        if (encoded.isEmpty()) {
            return "";
        }
        return new String(Base64.getDecoder().decode(encoded), StandardCharsets.UTF_8);
    }

    public String getType() {
        return type;
    }

    public String getSender() {
        return sender;
    }

    public String getTarget() {
        return target;
    }

    public String getIvBase64() {
        return ivBase64;
    }

    public String getPayloadBase64() {
        return payloadBase64;
    }

    public String getDigestHex() {
        return digestHex;
    }

    public long getTimestamp() {
        return timestamp;
    }
}
