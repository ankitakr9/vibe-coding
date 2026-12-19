package com.postvault.email.model;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;

import java.time.Instant;

@Entity
@Table(name = "email_messages")
public class EmailMessage {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "owner_user_id", nullable = false)
    private UserAccount owner;

    @Enumerated(EnumType.STRING)
    @Column(name = "folder", nullable = false, length = 20)
    private MailFolder folder;

    @Column(name = "sender_address", nullable = false, length = 255)
    private String senderAddress;

    @Column(name = "recipient_address", nullable = false, length = 255)
    private String recipientAddress;

    @Column(name = "cc_addresses", length = 500)
    private String ccAddresses;

    @Column(name = "subject", nullable = false, length = 255)
    private String subject;

    @Column(name = "body_encrypted", nullable = false, columnDefinition = "MEDIUMTEXT")
    private String bodyEncrypted;

    @Column(name = "message_uid", length = 255)
    private String messageUid;

    @Enumerated(EnumType.STRING)
    @Column(name = "protocol_used", nullable = false, length = 20)
    private MailProtocol protocolUsed;

    @Column(name = "delivery_status", nullable = false, length = 30)
    private String deliveryStatus;

    @Column(name = "is_read", nullable = false)
    private boolean read;

    @Column(name = "sent_or_received_at", nullable = false)
    private Instant sentOrReceivedAt = Instant.now();

    public EmailMessage() {
    }

    public Long getId() {
        return id;
    }

    public UserAccount getOwner() {
        return owner;
    }

    public void setOwner(UserAccount owner) {
        this.owner = owner;
    }

    public MailFolder getFolder() {
        return folder;
    }

    public void setFolder(MailFolder folder) {
        this.folder = folder;
    }

    public String getSenderAddress() {
        return senderAddress;
    }

    public void setSenderAddress(String senderAddress) {
        this.senderAddress = senderAddress;
    }

    public String getRecipientAddress() {
        return recipientAddress;
    }

    public void setRecipientAddress(String recipientAddress) {
        this.recipientAddress = recipientAddress;
    }

    public String getCcAddresses() {
        return ccAddresses;
    }

    public void setCcAddresses(String ccAddresses) {
        this.ccAddresses = ccAddresses;
    }

    public String getSubject() {
        return subject;
    }

    public void setSubject(String subject) {
        this.subject = subject;
    }

    public String getBodyEncrypted() {
        return bodyEncrypted;
    }

    public void setBodyEncrypted(String bodyEncrypted) {
        this.bodyEncrypted = bodyEncrypted;
    }

    public String getMessageUid() {
        return messageUid;
    }

    public void setMessageUid(String messageUid) {
        this.messageUid = messageUid;
    }

    public MailProtocol getProtocolUsed() {
        return protocolUsed;
    }

    public void setProtocolUsed(MailProtocol protocolUsed) {
        this.protocolUsed = protocolUsed;
    }

    public String getDeliveryStatus() {
        return deliveryStatus;
    }

    public void setDeliveryStatus(String deliveryStatus) {
        this.deliveryStatus = deliveryStatus;
    }

    public boolean isRead() {
        return read;
    }

    public void setRead(boolean read) {
        this.read = read;
    }

    public Instant getSentOrReceivedAt() {
        return sentOrReceivedAt;
    }

    public void setSentOrReceivedAt(Instant sentOrReceivedAt) {
        this.sentOrReceivedAt = sentOrReceivedAt;
    }
}
