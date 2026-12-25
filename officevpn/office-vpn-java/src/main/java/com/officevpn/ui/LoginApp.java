package com.officevpn.ui;

import com.officevpn.config.VpnConfig;
import com.officevpn.db.DatabaseManager;
import com.officevpn.network.VpnServer;
import javafx.application.Application;
import javafx.geometry.Insets;
import javafx.geometry.Pos;
import javafx.scene.Scene;
import javafx.scene.control.Button;
import javafx.scene.control.Label;
import javafx.scene.control.PasswordField;
import javafx.scene.control.Separator;
import javafx.scene.control.TextField;
import javafx.scene.layout.GridPane;
import javafx.scene.layout.HBox;
import javafx.scene.layout.VBox;
import javafx.stage.Stage;

/**
 * JavaFX Entry Point for OfficeVPN.
 * Allows launching either the Admin Console (with embedded VPN Socket Server)
 * or connecting as an Office Client employee over TCP Sockets.
 */
public class LoginApp extends Application {
    private DatabaseManager dbManager;

    @Override
    public void start(Stage primaryStage) {
        dbManager = new DatabaseManager();
        try {
            dbManager.seedDefaultUsersIfNeeded();
        } catch (Exception ex) {
            System.err.println("Note: MySQL not reachable at launch (" + ex.getMessage() + "). Configure db.properties.");
        }

        showLoginScene(primaryStage);
    }

    public void showLoginScene(Stage stage) {
        Label title = new Label("OfficeVPN");
        title.getStyleClass().add("brand-title");
        title.setStyle("-fx-font-size: 24px;");

        Label subtitle = new Label("Secure Office Communication over Java Sockets · AES-256-GCM / RSA-2048");
        subtitle.getStyleClass().add("muted-text");

        GridPane form = new GridPane();
        form.setHgap(12);
        form.setVgap(10);

        TextField hostField = new TextField(VpnConfig.getVpnHost());
        TextField portField = new TextField(String.valueOf(VpnConfig.getVpnPort()));
        TextField usernameField = new TextField("admin");
        PasswordField passwordField = new PasswordField();
        passwordField.setPromptText("Enter password");

        form.add(new Label("VPN Host"), 0, 0);
        form.add(hostField, 1, 0);
        form.add(new Label("TCP Port"), 0, 1);
        form.add(portField, 1, 1);
        form.add(new Label("Username"), 0, 2);
        form.add(usernameField, 1, 2);
        form.add(new Label("Password"), 0, 3);
        form.add(passwordField, 1, 3);

        Label statusLabel = new Label();
        statusLabel.setWrapText(true);

        Button clientLoginBtn = new Button("Connect VPN Client");
        clientLoginBtn.getStyleClass().add("button-primary");

        Button adminConsoleBtn = new Button("Open Admin Console");
        adminConsoleBtn.getStyleClass().add("button-secondary");

        clientLoginBtn.setOnAction(e -> {
            String host = hostField.getText().trim();
            int port;
            try {
                port = Integer.parseInt(portField.getText().trim());
            } catch (NumberFormatException ex) {
                statusLabel.setText("Invalid TCP port number.");
                statusLabel.getStyleClass().setAll("status-error");
                return;
            }
            String user = usernameField.getText().trim();
            String pass = passwordField.getText();
            if (user.isEmpty() || pass.isEmpty()) {
                statusLabel.setText("Enter both username and password.");
                statusLabel.getStyleClass().setAll("status-error");
                return;
            }
            ClientWorkspaceView view = new ClientWorkspaceView(stage, this, host, port, user, pass);
            view.show();
        });

        adminConsoleBtn.setOnAction(e -> {
            try {
                String user = usernameField.getText().trim();
                String pass = passwordField.getText();
                DatabaseManager.AuthResult auth = dbManager.authenticate(user, pass);
                if (!auth.authenticated() || !auth.user().isAdmin()) {
                    statusLabel.setText(auth.authenticated()
                            ? "Admin privileges required for Admin Console."
                            : auth.message());
                    statusLabel.getStyleClass().setAll("status-error");
                    return;
                }
                int port = Integer.parseInt(portField.getText().trim());
                VpnServer server = new VpnServer(port, dbManager);
                AdminDashboardView adminView = new AdminDashboardView(stage, this, dbManager, server, auth.user());
                adminView.show();
            } catch (Exception ex) {
                statusLabel.setText("Could not open Admin Console: " + ex.getMessage());
                statusLabel.getStyleClass().setAll("status-error");
            }
        });

        HBox buttons = new HBox(10, clientLoginBtn, adminConsoleBtn);
        buttons.setAlignment(Pos.CENTER_LEFT);

        VBox card = new VBox(14, title, subtitle, new Separator(), form, buttons, statusLabel);
        card.getStyleClass().add("card");
        card.setMaxWidth(480);

        VBox root = new VBox(card);
        root.setAlignment(Pos.CENTER);
        root.setPadding(new Insets(36));

        Scene scene = new Scene(root, 620, 440);
        scene.getStylesheets().add(getClass().getResource("/styles.css").toExternalForm());

        stage.setTitle("OfficeVPN — Sign In");
        stage.setScene(scene);
        stage.show();
    }

    public static void main(String[] args) {
        launch(args);
    }
}
