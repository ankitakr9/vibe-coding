package com.officevpn.ui;

import com.officevpn.network.VpnClient;
import javafx.application.Platform;
import javafx.collections.FXCollections;
import javafx.collections.ObservableList;
import javafx.geometry.Insets;
import javafx.geometry.Pos;
import javafx.scene.Scene;
import javafx.scene.control.Button;
import javafx.scene.control.ComboBox;
import javafx.scene.control.Label;
import javafx.scene.control.TextArea;
import javafx.scene.control.TextField;
import javafx.scene.layout.BorderPane;
import javafx.scene.layout.HBox;
import javafx.scene.layout.Priority;
import javafx.scene.layout.Region;
import javafx.scene.layout.VBox;
import javafx.stage.Stage;

/**
 * JavaFX Office Employee VPN Client GUI.
 * Establishes an encrypted TCP Socket tunnel and provides secure messaging
 * plus a toggleable live wire ciphertext inspector.
 */
public class ClientWorkspaceView {
    private final Stage stage;
    private final LoginApp loginApp;
    private final String host;
    private final int port;
    private final String username;
    private final String password;
    private final VpnClient client = new VpnClient();

    private final TextArea messageLog = new TextArea();
    private final TextArea wireLog = new TextArea();
    private final ObservableList<String> recipients = FXCollections.observableArrayList("BROADCAST");

    public ClientWorkspaceView(Stage stage, LoginApp loginApp,
                               String host, int port, String username, String password) {
        this.stage = stage;
        this.loginApp = loginApp;
        this.host = host;
        this.port = port;
        this.username = username;
        this.password = password;
    }

    public void show() {
        Label title = new Label("OfficeVPN Client");
        title.getStyleClass().add("brand-title");
        Label statusLabel = new Label("Establishing RSA-2048 + AES-256-GCM tunnel to " + host + ":" + port + "...");
        statusLabel.getStyleClass().add("muted-text");
        VBox brand = new VBox(2, title, statusLabel);

        Region spacer = new Region();
        HBox.setHgrow(spacer, Priority.ALWAYS);

        Button disconnectBtn = new Button("Disconnect");
        disconnectBtn.getStyleClass().add("button-danger");
        disconnectBtn.setOnAction(e -> {
            client.disconnect();
            loginApp.showLoginScene(stage);
        });

        HBox header = new HBox(12, brand, spacer, disconnectBtn);
        header.setAlignment(Pos.CENTER_LEFT);
        header.getStyleClass().add("header-bar");

        messageLog.setEditable(false);
        messageLog.setWrapText(true);
        wireLog.setEditable(false);
        wireLog.getStyleClass().add("mono-area");
        wireLog.setPrefRowCount(7);

        ComboBox<String> targetBox = new ComboBox<>(recipients);
        targetBox.setValue("BROADCAST");

        TextField inputField = new TextField();
        inputField.setPromptText("Write an encrypted message to send through the office tunnel...");
        HBox.setHgrow(inputField, Priority.ALWAYS);

        Button sendBtn = new Button("Send Encrypted");
        sendBtn.getStyleClass().add("button-primary");
        sendBtn.setOnAction(e -> {
            String text = inputField.getText().trim();
            if (text.isEmpty() || !client.isConnected()) return;
            try {
                client.sendMessage(targetBox.getValue(), text);
                inputField.clear();
            } catch (Exception ex) {
                messageLog.appendText("Send error: " + ex.getMessage() + "\n");
            }
        });
        inputField.setOnAction(e -> sendBtn.fire());

        HBox composer = new HBox(8, targetBox, inputField, sendBtn);
        composer.setAlignment(Pos.CENTER_LEFT);

        VBox center = new VBox(12,
                new Label("Decrypted Office Channel"), messageLog,
                composer,
                new Label("Live Wire Ciphertext Inspector (Base64 IV + AES-256-GCM)"), wireLog
        );
        center.setPadding(new Insets(16));
        VBox.setVgrow(messageLog, Priority.ALWAYS);

        BorderPane root = new BorderPane();
        root.setTop(header);
        root.setCenter(center);

        Scene scene = new Scene(root, 900, 620);
        scene.getStylesheets().add(getClass().getResource("/styles.css").toExternalForm());

        stage.setTitle("OfficeVPN Client — " + username);
        stage.setScene(scene);
        stage.setOnCloseRequest(e -> client.disconnect());
        stage.show();

        client.setOnMessage(msg -> Platform.runLater(() ->
                messageLog.appendText("[" + msg.target() + "] " + msg.sender() + ": " + msg.plaintext() + "\n")));
        client.setOnPeersUpdated(peers -> Platform.runLater(() -> {
            String current = targetBox.getValue();
            recipients.setAll("BROADCAST");
            for (String p : peers) {
                if (!p.equals(username) && !recipients.contains(p)) {
                    recipients.add(p);
                }
            }
            targetBox.setValue(recipients.contains(current) ? current : "BROADCAST");
        }));
        client.setOnWirePacket(frame -> Platform.runLater(() ->
                wireLog.appendText(frame + "\n")));
        client.setOnDisconnected(reason -> Platform.runLater(() -> {
            statusLabel.setText(reason);
            statusLabel.getStyleClass().setAll("status-error");
        }));

        Thread connectThread = new Thread(() -> {
            try {
                VpnClient.ConnectionInfo info = client.connect(host, port, username, password);
                Platform.runLater(() -> {
                    statusLabel.setText("Connected · " + info.fullName() + " · Virtual IP "
                            + info.virtualIp() + " · " + info.cipherSuite());
                    statusLabel.getStyleClass().setAll("status-ok");
                });
            } catch (Exception ex) {
                Platform.runLater(() -> {
                    statusLabel.setText("Connection failed: " + ex.getMessage());
                    statusLabel.getStyleClass().setAll("status-error");
                });
            }
        }, "vpn-connect-task");
        connectThread.setDaemon(true);
        connectThread.start();
    }
}
