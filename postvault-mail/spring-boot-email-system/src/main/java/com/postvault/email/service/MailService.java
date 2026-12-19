package com.postvault.email.service;

import com.postvault.email.dto.ComposeEmailForm;
import com.postvault.email.model.EmailMessage;
import com.postvault.email.model.MailFolder;
import com.postvault.email.model.MailProtocol;
import com.postvault.email.model.UserAccount;
import com.postvault.email.repository.EmailMessageRepository;
import jakarta.mail.Address;
import jakarta.mail.BodyPart;
import jakarta.mail.Folder;
import jakarta.mail.Message;
import jakarta.mail.MessagingException;
import jakarta.mail.Multipart;
import jakarta.mail.Session;
import jakarta.mail.Store;
import jakarta.mail.internet.AddressException;
import jakarta.mail.internet.InternetAddress;
import jakarta.mail.internet.MimeMessage;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.ArrayList;
import java.util.Date;
import java.util.List;
import java.util.Optional;
import java.util.Properties;

/**
 * Integrates JavaMail API (Jakarta Mail) for outbound SMTP delivery and inbound POP3 polling.
 * Enforces CRLF header sanitization, address validation, and AES-256-GCM storage encryption.
 */
@Service
public class MailService {

    private static final Logger log = LoggerFactory.getLogger(MailService.class);

    private final JavaMailSender mailSender;
    private final EmailMessageRepository emailRepository;
    private final CryptoService cryptoService;
    private final AuditLogService auditLogService;

    @Value("${app.mail.from-address}")
    private String fromAddress;

    @Value("${app.mail.pop3.host:}")
    private String pop3Host;

    @Value("${app.mail.pop3.port:995}")
    private int pop3Port;

    @Value("${app.mail.pop3.ssl:true}")
    private boolean pop3Ssl;

    @Value("${app.mail.pop3.username:}")
    private String pop3Username;

    @Value("${app.mail.pop3.password:}")
    private String pop3Password;

    @Value("${app.mail.pop3.max-fetch:25}")
    private int pop3MaxFetch;

    public MailService(
            JavaMailSender mailSender,
            EmailMessageRepository emailRepository,
            CryptoService cryptoService,
            AuditLogService auditLogService
    ) {
        this.mailSender = mailSender;
        this.emailRepository = emailRepository;
        this.cryptoService = cryptoService;
        this.auditLogService = auditLogService;
    }

    @Transactional
    public EmailMessage sendViaSmtp(UserAccount sender, ComposeEmailForm form) throws MessagingException {
        String cleanTo = sanitizeHeader(form.getTo());
        String cleanSubject = sanitizeHeader(form.getSubject());
        validateEmailAddress(cleanTo);

        String[] ccList = parseAndValidateCc(form.getCc());

        MimeMessage mimeMessage = mailSender.createMimeMessage();
        MimeMessageHelper helper = new MimeMessageHelper(mimeMessage, false, StandardCharsets.UTF_8.name());
        helper.setFrom(sanitizeHeader(fromAddress));
        helper.setReplyTo(sanitizeHeader(sender.getEmail()));
        helper.setTo(cleanTo);
        if (ccList.length > 0) {
            helper.setCc(ccList);
        }
        helper.setSubject(cleanSubject);
        helper.setText(form.getBody(), false);
        helper.setSentDate(new Date());

        mailSender.send(mimeMessage);

        EmailMessage record = new EmailMessage();
        record.setOwner(sender);
        record.setFolder(MailFolder.SENT);
        record.setSenderAddress(sender.getEmail());
        record.setRecipientAddress(cleanTo);
        record.setCcAddresses(ccList.length > 0 ? String.join(", ", ccList) : null);
        record.setSubject(cleanSubject);
        record.setBodyEncrypted(cryptoService.encrypt(form.getBody()));
        record.setMessageUid(mimeMessage.getMessageID());
        record.setProtocolUsed(MailProtocol.SMTP);
        record.setDeliveryStatus("SENT");
        record.setRead(true);
        record.setSentOrReceivedAt(Instant.now());

        EmailMessage saved = emailRepository.save(record);
        auditLogService.record(sender.getEmail(), "EMAIL_SENT_SMTP", "Sent message to " + cleanTo);
        return saved;
    }

    @Transactional
    public int syncInboxViaPop3(UserAccount owner) throws MessagingException, IOException {
        if (pop3Host.isBlank() || pop3Username.isBlank() || pop3Password.isBlank()) {
            throw new IllegalStateException("POP3 credentials are not configured in environment variables.");
        }

        Properties props = new Properties();
        String protocol = pop3Ssl ? "pop3s" : "pop3";
        props.put("mail.store.protocol", protocol);
        props.put("mail." + protocol + ".host", pop3Host);
        props.put("mail." + protocol + ".port", String.valueOf(pop3Port));
        props.put("mail." + protocol + ".ssl.enable", String.valueOf(pop3Ssl));
        props.put("mail." + protocol + ".connectiontimeout", "8000");
        props.put("mail." + protocol + ".timeout", "8000");

        Session session = Session.getInstance(props);
        Store store = session.getStore(protocol);
        int importedCount = 0;

        try {
            store.connect(pop3Host, pop3Port, pop3Username, pop3Password);
            Folder inbox = store.getFolder("INBOX");
            inbox.open(Folder.READ_ONLY);

            try {
                Message[] messages = inbox.getMessages();
                int startIndex = Math.max(0, messages.length - pop3MaxFetch);

                for (int i = messages.length - 1; i >= startIndex; i--) {
                    Message msg = messages[i];
                    String uid = buildStableUid(msg, i);
                    if (emailRepository.existsByOwnerAndMessageUid(owner, uid)) {
                        continue;
                    }

                    EmailMessage saved = new EmailMessage();
                    saved.setOwner(owner);
                    saved.setFolder(MailFolder.INBOX);
                    saved.setSenderAddress(extractFirstAddress(msg.getFrom(), "unknown@sender"));
                    saved.setRecipientAddress(extractFirstAddress(msg.getRecipients(Message.RecipientType.TO), owner.getEmail()));
                    saved.setSubject(truncate(sanitizeHeader(msg.getSubject()), 255, "(No subject)"));
                    saved.setBodyEncrypted(cryptoService.encrypt(extractPlainText(msg)));
                    saved.setMessageUid(uid);
                    saved.setProtocolUsed(MailProtocol.POP3);
                    saved.setDeliveryStatus("RECEIVED");
                    saved.setRead(false);
                    Date received = msg.getSentDate() != null ? msg.getSentDate() : new Date();
                    saved.setSentOrReceivedAt(received.toInstant());

                    emailRepository.save(saved);
                    importedCount++;
                }
            } finally {
                if (inbox.isOpen()) {
                    inbox.close(false);
                }
            }
        } finally {
            if (store.isConnected()) {
                store.close();
            }
        }

        auditLogService.record(owner.getEmail(), "INBOX_SYNC_POP3", "Fetched " + importedCount + " new message(s) via POP3.");
        log.info("POP3 sync complete for {}: {} new messages stored.", owner.getEmail(), importedCount);
        return importedCount;
    }

    @Transactional(readOnly = true)
    public List<EmailMessage> listFolder(UserAccount owner, MailFolder folder, String query) {
        if (query != null && !query.isBlank()) {
            return emailRepository.searchFolder(owner, folder, query.trim());
        }
        return emailRepository.findByOwnerAndFolderOrderBySentOrReceivedAtDesc(owner, folder);
    }

    @Transactional
    public Optional<EmailMessage> openOwnedMessage(UserAccount owner, Long messageId) {
        Optional<EmailMessage> found = emailRepository.findByIdAndOwner(messageId, owner);
        found.ifPresent(msg -> {
            if (!msg.isRead()) {
                msg.setRead(true);
                emailRepository.save(msg);
            }
        });
        return found;
    }

    public String decryptBody(EmailMessage message) {
        return cryptoService.decrypt(message.getBodyEncrypted());
    }

    @Transactional
    public boolean moveToTrashOrDelete(UserAccount owner, Long messageId) {
        Optional<EmailMessage> found = emailRepository.findByIdAndOwner(messageId, owner);
        if (found.isEmpty()) {
            return false;
        }
        EmailMessage msg = found.get();
        if (msg.getFolder() == MailFolder.TRASH) {
            emailRepository.delete(msg);
            auditLogService.record(owner.getEmail(), "EMAIL_DELETED", "Permanently deleted message #" + messageId);
        } else {
            msg.setFolder(MailFolder.TRASH);
            emailRepository.save(msg);
        }
        return true;
    }

    public long unreadInboxCount(UserAccount owner) {
        return emailRepository.countByOwnerAndFolderAndReadFalse(owner, MailFolder.INBOX);
    }

    public long folderCount(UserAccount owner, MailFolder folder) {
        return emailRepository.countByOwnerAndFolder(owner, folder);
    }

    private String sanitizeHeader(String value) {
        if (value == null) {
            return "";
        }
        return value.replace('\r', ' ').replace('\n', ' ').trim();
    }

    private void validateEmailAddress(String email) throws AddressException {
        InternetAddress address = new InternetAddress(email, true);
        address.validate();
    }

    private String[] parseAndValidateCc(String ccRaw) throws AddressException {
        if (ccRaw == null || ccRaw.isBlank()) {
            return new String[0];
        }
        List<String> valid = new ArrayList<>();
        for (String token : ccRaw.split(",")) {
            String cleaned = sanitizeHeader(token);
            if (!cleaned.isEmpty()) {
                validateEmailAddress(cleaned);
                valid.add(cleaned);
            }
        }
        return valid.toArray(String[]::new);
    }

    private String buildStableUid(Message message, int fallbackIndex) throws MessagingException {
        String[] headers = message.getHeader("Message-ID");
        if (headers != null && headers.length > 0 && !headers[0].isBlank()) {
            return truncate(sanitizeHeader(headers[0]), 255, "msg-" + fallbackIndex);
        }
        Date sent = message.getSentDate();
        String stamp = sent != null ? String.valueOf(sent.getTime()) : String.valueOf(fallbackIndex);
        return truncate("pop3-" + stamp + "-" + sanitizeHeader(message.getSubject()), 255, "msg-" + fallbackIndex);
    }

    private String extractFirstAddress(Address[] addresses, String fallback) {
        if (addresses == null || addresses.length == 0) {
            return fallback;
        }
        Address first = addresses[0];
        if (first instanceof InternetAddress internetAddress) {
            return truncate(sanitizeHeader(internetAddress.getAddress()), 255, fallback);
        }
        return truncate(sanitizeHeader(first.toString()), 255, fallback);
    }

    private String extractPlainText(Object content) throws MessagingException, IOException {
        if (content instanceof Message msg) {
            return extractPlainText(msg.getContent());
        }
        if (content instanceof String text) {
            return text;
        }
        if (content instanceof Multipart multipart) {
            StringBuilder buffer = new StringBuilder();
            for (int i = 0; i < multipart.getCount(); i++) {
                BodyPart part = multipart.getBodyPart(i);
                if (part.isMimeType("text/plain")) {
                    buffer.append(part.getContent().toString());
                    break;
                }
            }
            if (buffer.isEmpty() && multipart.getCount() > 0) {
                buffer.append(extractPlainText(multipart.getBodyPart(0).getContent()));
            }
            return buffer.toString();
        }
        return "";
    }

    private String truncate(String value, int maxLen, String fallback) {
        if (value == null || value.isBlank()) {
            return fallback;
        }
        return value.length() > maxLen ? value.substring(0, maxLen) : value;
    }
}
