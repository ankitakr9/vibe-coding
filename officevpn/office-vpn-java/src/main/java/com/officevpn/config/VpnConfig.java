package com.officevpn.config;

import java.io.IOException;
import java.io.InputStream;
import java.util.Properties;

/**
 * Loads VPN socket and MySQL JDBC settings from environment variables
 * or /db.properties on the classpath.
 */
public final class VpnConfig {
    private static final Properties PROPS = new Properties();

    static {
        try (InputStream in = VpnConfig.class.getClassLoader().getResourceAsStream("db.properties")) {
            if (in != null) {
                PROPS.load(in);
            }
        } catch (IOException ignored) {
            // Fall back to environment variables and safe localhost defaults
        }
    }

    private VpnConfig() {
    }

    private static String get(String envKey, String propKey, String fallback) {
        String envVal = System.getenv(envKey);
        if (envVal != null && !envVal.isBlank()) {
            return envVal.trim();
        }
        String propVal = PROPS.getProperty(propKey);
        if (propVal != null && !propVal.isBlank()) {
            return propVal.trim();
        }
        return fallback;
    }

    public static String getVpnHost() {
        return get("VPN_HOST", "vpn.host", "127.0.0.1");
    }

    public static int getVpnPort() {
        try {
            return Integer.parseInt(get("VPN_PORT", "vpn.port", "9443"));
        } catch (NumberFormatException ex) {
            return 9443;
        }
    }

    public static String getSubnetPrefix() {
        return get("VPN_SUBNET_PREFIX", "vpn.subnet.prefix", "10.8.0.");
    }

    public static String getDbUrl() {
        return get(
                "VPN_DB_URL",
                "db.url",
                "jdbc:mysql://localhost:3306/office_vpn?useSSL=false&allowPublicKeyRetrieval=true&serverTimezone=UTC"
        );
    }

    public static String getDbUser() {
        return get("VPN_DB_USER", "db.user", "root");
    }

    public static String getDbPassword() {
        return get("VPN_DB_PASSWORD", "db.password", "");
    }
}
