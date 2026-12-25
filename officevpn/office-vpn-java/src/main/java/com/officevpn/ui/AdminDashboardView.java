package com.officevpn.ui;

import com.officevpn.db.DatabaseManager;
import com.officevpn.model.ConnectionLog;
import com.officevpn.model.User;
import com.officevpn.network.VpnServer;
import javafx.application.Platform;
import javafx.beans.property.SimpleStringProperty;
import javafx.collections.FXCollections;
import javafx.collections.ObservableList;
import javafx.geometry.Insets;
import javafx.geometry.Pos;
import javafx.scene.Scene;
import javafx.scene.control.Button;
import javafx.scene.control.ComboBox;
import javafx.scene.control.Label;
import javafx.scene.control.PasswordField;
import javafx.scene.control.Tab;
import javafx.scene.control.TabPane;
import javafx.scene.control.TableColumn;
import javafx.scene.control.TableView;
import javafx.scene.control.TextArea;
import javafx.scene.control.TextField;
import javafx.scene.layout.BorderPane;
import javafx.scene.layout.HBox;
import javafx.scene.layout.Priority;
import javafx.scene.layout.Region;
import javafx.scene.layout.VBox;
import javafx.stage.Stage;

import java.time.format.DateTimeFormatter;

/**
 * JavaFX Admin Console for managing VPN socket server, user access control,
 * active tunnels, and MySQL connection audit logs.
 */
public class AdminDashboardView {
    private static final DateTimeFormatter TS_FMT = DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm:ss");

    private final Stage stage;
    private final LoginApp loginApp;
    private final DatabaseManager dbManager;
    private final VpnServer vpnServer;
    private final User adminUser;

    private final ObservableList<VpnServer.ActiveSession> sessionItems = FXCollections.observableArrayList();
    private final ObservableList<User> userItems = FXCollections.observableArrayList();
    private final ObservableList<ConnectionLog> logItems = FXCollections.observableArrayList();
    private final TextArea serverConsole = new TextArea();

    public AdminDashboardView(Stage stage, LoginApp loginApp, DatabaseManager dbManager,
                              VpnServer vpnServer, User adminUser) {
        this.stage = stage;
        this.loginApp = loginApp;
        this.dbManager = dbManager;
        this.vpnServer = vpnServer;
        this.adminUser = adminUser;
    }

    public void show() {
        serverConsole.setEditable(false);
        serverConsole.getStyleClass().add("mono-area");
        serverConsole.setPrefRowCount(8);

        vpnServer.setEventListener(msg -> Platform.runLater(() ->
                serverConsole.appendText(java.time.LocalTime.now().withNano(0) + "  " + msg + "\n")));
        vpnServer.setOnSessionsChanged(() -> Platform.runLater(this::refreshAll));

        // Header
        Label title = new Label("OfficeVPN Admin Console");
        title.getStyleClass().add("brand-title");
        Label subtitle = new Label("Signed in as " + adminUser.getFullName() + " · TCP Port " + vpnServer.getPort());
        subtitle.getStyleClass().add("muted-text");
        VBox brand = new VBox(2, title, subtitle);

        Region spacer = new Region();
        HBox.setHgrow(spacer, Priority.ALWAYS);

        Button serverToggleBtn = new Button("Start VPN Server");
        serverToggleBtn.getStyleClass().add("button-primary");
        serverToggleBtn.setOnAction(e -> {
            if (!vpnServer.isRunning()) {
                try {
                    vpnServer.start();
                    serverToggleBtn.setText("Stop VPN Server");
                    serverToggleBtn.getStyleClass().setAll("button-danger");
                } catch (Exception ex) {
                    serverConsole.appendText("ERROR: " + ex.getMessage() + "\n");
                }
            } else {
                vpnServer.stop();
                serverToggleBtn.setText("Start VPN Server");
                serverToggleBtn.getStyleClass().setAll("button-primary");
            }
        });

        Button signOutBtn = new Button("Sign Out");
        signOutBtn.getStyleClass().add("button-secondary");
        signOutBtn.setOnAction(e -> {
            vpnServer.stop();
            loginApp.showLoginScene(stage);
        });

        HBox header = new HBox(12, brand, spacer, serverToggleBtn, signOutBtn);
        header.setAlignment(Pos.CENTER_LEFT);
        header.getStyleClass().add("header-bar");

        TabPane tabs = new TabPane(
                buildTunnelsTab(),
                buildUsersTab(),
                buildLogsTab()
        );
        tabs.setTabClosingPolicy(TabPane.TabClosingPolicy.UNAVAILABLE);

        BorderPane root = new BorderPane();
        root.setTop(header);
        root.setCenter(tabs);

        Scene scene = new Scene(root, 1080, 680);
        scene.getStylesheets().add(getClass().getResource("/styles.css").toExternalForm());

        stage.setTitle("OfficeVPN — Admin Console");
        stage.setScene(scene);
        stage.setOnCloseRequest(e -> vpnServer.stop());
        stage.show();

        refreshAll();
    }

    private Tab buildTunnelsTab() {
        TableView<VpnServer.ActiveSession> table = new TableView<>(sessionItems);
        TableColumn<VpnServer.ActiveSession, String> userCol = new TableColumn<>("Username");
        userCol.setCellValueFactory(d -> new SimpleStringProperty(d.getValue().username()));
        TableColumn<VpnServer.ActiveSession, String> nameCol = new TableColumn<>("Full Name");
        nameCol.setCellValueFactory(d -> new SimpleStringProperty(d.getValue().fullName()));
        TableColumn<VpnServer.ActiveSession, String> vipCol = new TableColumn<>("Virtual IP");
        vipCol.setCellValueFactory(d -> new SimpleStringProperty(d.getValue().virtualIp()));
        TableColumn<VpnServer.ActiveSession, String> cipCol = new TableColumn<>("Client IP");
        cipCol.setCellValueFactory(d -> new SimpleStringProperty(d.getValue().clientIp()));
        TableColumn<VpnServer.ActiveSession, String> txCol = new TableColumn<>("Sent (B)");
        txCol.setCellValueFactory(d -> new SimpleStringProperty(String.valueOf(d.getValue().bytesSent())));
        TableColumn<VpnServer.ActiveSession, String> rxCol = new TableColumn<>("Recv (B)");
        rxCol.setCellValueFactory(d -> new SimpleStringProperty(String.valueOf(d.getValue().bytesReceived())));
        table.getColumns().addAll(userCol, nameCol, vipCol, cipCol, txCol, rxCol);
        table.setColumnResizePolicy(TableView.CONSTRAINED_RESIZE_POLICY_ALL_COLUMNS);

        Button kickBtn = new Button("Disconnect Selected");
        kickBtn.getStyleClass().add("button-danger");
        kickBtn.setOnAction(e -> {
            VpnServer.ActiveSession selected = table.getSelectionModel().getSelectedItem();
            if (selected != null) {
                vpnServer.kickUser(selected.username(), "Disconnected by administrator");
                refreshAll();
            }
        });

        Button refreshBtn = new Button("Refresh");
        refreshBtn.getStyleClass().add("button-secondary");
        refreshBtn.setOnAction(e -> refreshAll());

        HBox actions = new HBox(10, kickBtn, refreshBtn);
        VBox box = new VBox(12, new Label("Active Encrypted Socket Tunnels"), table, actions,
                new Label("Socket Server Event Log"), serverConsole);
        box.setPadding(new Insets(16));
        VBox.setVgrow(table, Priority.ALWAYS);
        return new Tab("Active Tunnels", box);
    }

    private Tab buildUsersTab() {
        TableView<User> table = new TableView<>(userItems);
        TableColumn<User, String> userCol = new TableColumn<>("Username");
        userCol.setCellValueFactory(d -> new SimpleStringProperty(d.getValue().getUsername()));
        TableColumn<User, String> nameCol = new TableColumn<>("Name");
        nameCol.setCellValueFactory(d -> new SimpleStringProperty(d.getValue().getFullName()));
        TableColumn<User, String> deptCol = new TableColumn<>("Department");
        deptCol.setCellValueFactory(d -> new SimpleStringProperty(d.getValue().getDepartment()));
        TableColumn<User, String> roleCol = new TableColumn<>("Role");
        roleCol.setCellValueFactory(d -> new SimpleStringProperty(d.getValue().getRole()));
        TableColumn<User, String> ipCol = new TableColumn<>("Virtual IP");
        ipCol.setCellValueFactory(d -> new SimpleStringProperty(d.getValue().getVirtualIp()));
        TableColumn<User, String> accessCol = new TableColumn<>("Access");
        accessCol.setCellValueFactory(d -> new SimpleStringProperty(d.getValue().getAccessLabel()));
        table.getColumns().addAll(userCol, nameCol, deptCol, roleCol, ipCol, accessCol);
        table.setColumnResizePolicy(TableView.CONSTRAINED_RESIZE_POLICY_ALL_COLUMNS);

        TextField newUserField = new TextField();
        newUserField.setPromptText("username");
        TextField newNameField = new TextField();
        newNameField.setPromptText("Full Name");
        TextField newEmailField = new TextField();
        newEmailField.setPromptText("email@office.local");
        TextField newDeptField = new TextField();
        newDeptField.setPromptText("Department");
        ComboBox<String> roleBox = new ComboBox<>(FXCollections.observableArrayList("USER", "ADMIN"));
        roleBox.setValue("USER");
        PasswordField newPassField = new PasswordField();
        newPassField.setPromptText("Password");

        Label feedback = new Label();
        Button addBtn = new Button("Add User");
        addBtn.getStyleClass().add("button-primary");
        addBtn.setOnAction(e -> {
            try {
                dbManager.createUser(
                        newUserField.getText(), newNameField.getText(), newEmailField.getText(),
                        newDeptField.getText(), roleBox.getValue(), newPassField.getText(), true
                );
                newUserField.clear();
                newNameField.clear();
                newEmailField.clear();
                newDeptField.clear();
                newPassField.clear();
                feedback.setText("User saved to MySQL.");
                feedback.getStyleClass().setAll("status-ok");
                refreshAll();
            } catch (Exception ex) {
                feedback.setText("Error: " + ex.getMessage());
                feedback.getStyleClass().setAll("status-error");
            }
        });

        Button toggleAccessBtn = new Button("Revoke / Restore Access");
        toggleAccessBtn.getStyleClass().add("button-secondary");
        toggleAccessBtn.setOnAction(e -> {
            User selected = table.getSelectionModel().getSelectedItem();
            if (selected == null) return;
            try {
                boolean nextActive = !selected.isActive();
                dbManager.setUserAccess(selected.getUserId(), nextActive);
                if (!nextActive) {
                    vpnServer.kickUser(selected.getUsername(), "VPN access revoked");
                }
                refreshAll();
            } catch (Exception ex) {
                feedback.setText("Error: " + ex.getMessage());
            }
        });

        Button deleteBtn = new Button("Delete User");
        deleteBtn.getStyleClass().add("button-danger");
        deleteBtn.setOnAction(e -> {
            User selected = table.getSelectionModel().getSelectedItem();
            if (selected == null) return;
            try {
                vpnServer.kickUser(selected.getUsername(), "Account deleted");
                dbManager.deleteUser(selected.getUserId());
                refreshAll();
            } catch (Exception ex) {
                feedback.setText("Error: " + ex.getMessage());
            }
        });

        HBox addRow = new HBox(8, newUserField, newNameField, newEmailField, newDeptField, roleBox, newPassField, addBtn);
        HBox manageRow = new HBox(10, toggleAccessBtn, deleteBtn, feedback);
        VBox box = new VBox(12, new Label("Office VPN Access Directory (MySQL)"), table, manageRow, addRow);
        box.setPadding(new Insets(16));
        VBox.setVgrow(table, Priority.ALWAYS);
        return new Tab("User Access", box);
    }

    private Tab buildLogsTab() {
        TableView<ConnectionLog> table = new TableView<>(logItems);
        TableColumn<ConnectionLog, String> timeCol = new TableColumn<>("Timestamp");
        timeCol.setCellValueFactory(d -> new SimpleStringProperty(d.getValue().getEventTime().format(TS_FMT)));
        TableColumn<ConnectionLog, String> userCol = new TableColumn<>("Username");
        userCol.setCellValueFactory(d -> new SimpleStringProperty(d.getValue().getUsername()));
        TableColumn<ConnectionLog, String> ipCol = new TableColumn<>("Client IP");
        ipCol.setCellValueFactory(d -> new SimpleStringProperty(d.getValue().getClientIp()));
        TableColumn<ConnectionLog, String> vipCol = new TableColumn<>("Virtual IP");
        vipCol.setCellValueFactory(d -> new SimpleStringProperty(
                d.getValue().getVirtualIp() != null ? d.getValue().getVirtualIp() : "—"));
        TableColumn<ConnectionLog, String> eventCol = new TableColumn<>("Event");
        eventCol.setCellValueFactory(d -> new SimpleStringProperty(d.getValue().getEventType()));
        TableColumn<ConnectionLog, String> statusCol = new TableColumn<>("Status");
        statusCol.setCellValueFactory(d -> new SimpleStringProperty(d.getValue().getStatus()));
        TableColumn<ConnectionLog, String> notesCol = new TableColumn<>("Notes");
        notesCol.setCellValueFactory(d -> new SimpleStringProperty(d.getValue().getNotes()));
        table.getColumns().addAll(timeCol, userCol, ipCol, vipCol, eventCol, statusCol, notesCol);
        table.setColumnResizePolicy(TableView.CONSTRAINED_RESIZE_POLICY_ALL_COLUMNS);

        Button refreshBtn = new Button("Refresh Logs");
        refreshBtn.getStyleClass().add("button-secondary");
        refreshBtn.setOnAction(e -> refreshAll());

        VBox box = new VBox(12, new Label("MySQL Connection Audit Logs"), table, refreshBtn);
        box.setPadding(new Insets(16));
        VBox.setVgrow(table, Priority.ALWAYS);
        return new Tab("Connection Logs", box);
    }

    private void refreshAll() {
        sessionItems.setAll(vpnServer.getActiveSessions());
        try {
            userItems.setAll(dbManager.listAllUsers());
            logItems.setAll(dbManager.listRecentLogs(200));
        } catch (Exception ex) {
            serverConsole.appendText("MySQL refresh warning: " + ex.getMessage() + "\n");
        }
    }
}
