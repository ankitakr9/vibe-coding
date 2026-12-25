package com.officevpn.model;

import java.time.LocalDateTime;

/**
 * Represents a single VPN socket connection or security audit record in MySQL.
 */
public class ConnectionLog {
    private long logId;
    private Integer userId;
    private String username;
    private String clientIp;
    private String virtualIp;
    private String cipherSuite;
    private String eventType;
    private String status;
    private long bytesSent;
    private long bytesReceived;
    private String notes;
    private LocalDateTime eventTime;

    public ConnectionLog(long logId, Integer userId, String username, String clientIp,
                         String virtualIp, String cipherSuite, String eventType,
                         String status, long bytesSent, long bytesReceived,
                         String notes, LocalDateTime eventTime) {
        this.logId = logId;
        this.userId = userId;
        this.username = username;
        this.clientIp = clientIp;
        this.virtualIp = virtualIp;
        this.cipherSuite = cipherSuite;
        this.eventType = eventType;
        this.status = status;
        this.bytesSent = bytesSent;
        this.bytesReceived = bytesReceived;
        this.notes = notes;
        this.eventTime = eventTime;
    }

    public long getLogId() {
        return logId;
    }

    public Integer getUserId() {
        return userId;
    }

    public String getUsername() {
        return username;
    }

    public String getClientIp() {
        return clientIp;
    }

    public String getVirtualIp() {
        return virtualIp;
    }

    public String getCipherSuite() {
        return cipherSuite;
    }

    public String getEventType() {
        return eventType;
    }

    public String getStatus() {
        return status;
    }

    public long getBytesSent() {
        return bytesSent;
    }

    public long getBytesReceived() {
        return bytesReceived;
    }

    public String getNotes() {
        return notes;
    }

    public LocalDateTime getEventTime() {
        return eventTime;
    }
}
