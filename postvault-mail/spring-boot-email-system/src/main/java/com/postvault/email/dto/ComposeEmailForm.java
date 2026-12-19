package com.postvault.email.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public class ComposeEmailForm {

    @NotBlank(message = "Recipient address is required.")
    @Email(message = "Enter a valid recipient email address.")
    @Size(max = 255)
    private String to;

    @Size(max = 500)
    private String cc;

    @NotBlank(message = "Subject is required.")
    @Size(max = 200, message = "Subject cannot exceed 200 characters.")
    private String subject;

    @NotBlank(message = "Message body cannot be empty.")
    @Size(max = 20000, message = "Message body exceeds the 20,000 character limit.")
    private String body;

    public String getTo() {
        return to;
    }

    public void setTo(String to) {
        this.to = to;
    }

    public String getCc() {
        return cc;
    }

    public void setCc(String cc) {
        this.cc = cc;
    }

    public String getSubject() {
        return subject;
    }

    public void setSubject(String subject) {
        this.subject = subject;
    }

    public String getBody() {
        return body;
    }

    public void setBody(String body) {
        this.body = body;
    }
}
