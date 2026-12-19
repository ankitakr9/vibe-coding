package com.postvault.email.controller;

import com.postvault.email.dto.ComposeEmailForm;
import com.postvault.email.model.EmailMessage;
import com.postvault.email.model.MailFolder;
import com.postvault.email.model.UserAccount;
import com.postvault.email.service.MailService;
import com.postvault.email.service.UserService;
import jakarta.mail.MessagingException;
import jakarta.validation.Valid;
import org.springframework.security.core.Authentication;
import org.springframework.stereotype.Controller;
import org.springframework.ui.Model;
import org.springframework.validation.BindingResult;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.ModelAttribute;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.servlet.mvc.support.RedirectAttributes;

import java.io.IOException;
import java.util.List;
import java.util.Optional;

@Controller
@RequestMapping("/mail")
public class MailController {

    private final MailService mailService;
    private final UserService userService;

    public MailController(MailService mailService, UserService userService) {
        this.mailService = mailService;
        this.userService = userService;
    }

    @GetMapping("/{folderName}")
    public String listFolder(
            @PathVariable String folderName,
            @RequestParam(value = "q", required = false) String query,
            Authentication authentication,
            Model model
    ) {
        UserAccount currentUser = requireUser(authentication);
        MailFolder folder = parseFolder(folderName);
        List<EmailMessage> messages = mailService.listFolder(currentUser, folder, query);

        populateSidebarMetrics(model, currentUser, folder);
        model.addAttribute("messages", messages);
        model.addAttribute("query", query == null ? "" : query);
        model.addAttribute("currentUser", currentUser);
        return "mail/folder";
    }

    @GetMapping("/compose")
    public String showCompose(Authentication authentication, Model model) {
        UserAccount currentUser = requireUser(authentication);
        populateSidebarMetrics(model, currentUser, null);
        model.addAttribute("composeForm", new ComposeEmailForm());
        model.addAttribute("currentUser", currentUser);
        return "mail/compose";
    }

    @PostMapping("/send")
    public String sendEmail(
            @Valid @ModelAttribute("composeForm") ComposeEmailForm form,
            BindingResult bindingResult,
            Authentication authentication,
            Model model,
            RedirectAttributes redirectAttributes
    ) {
        UserAccount currentUser = requireUser(authentication);
        if (bindingResult.hasErrors()) {
            populateSidebarMetrics(model, currentUser, null);
            model.addAttribute("currentUser", currentUser);
            return "mail/compose";
        }
        try {
            mailService.sendViaSmtp(currentUser, form);
            redirectAttributes.addFlashAttribute("statusMessage", "Message sent via SMTP and encrypted in Sent history.");
            return "redirect:/mail/sent";
        } catch (MessagingException | IllegalArgumentException ex) {
            populateSidebarMetrics(model, currentUser, null);
            model.addAttribute("currentUser", currentUser);
            model.addAttribute("errorMessage", "SMTP delivery failed: " + ex.getMessage());
            return "mail/compose";
        }
    }

    @PostMapping("/sync")
    public String syncPop3(Authentication authentication, RedirectAttributes redirectAttributes) {
        UserAccount currentUser = requireUser(authentication);
        try {
            int imported = mailService.syncInboxViaPop3(currentUser);
            redirectAttributes.addFlashAttribute("statusMessage", "POP3 sync complete: " + imported + " new message(s) stored.");
        } catch (MessagingException | IOException | IllegalStateException ex) {
            redirectAttributes.addFlashAttribute("errorMessage", "POP3 sync error: " + ex.getMessage());
        }
        return "redirect:/mail/inbox";
    }

    @GetMapping("/message/{id}")
    public String viewMessage(
            @PathVariable Long id,
            Authentication authentication,
            Model model,
            RedirectAttributes redirectAttributes
    ) {
        UserAccount currentUser = requireUser(authentication);
        Optional<EmailMessage> found = mailService.openOwnedMessage(currentUser, id);
        if (found.isEmpty()) {
            redirectAttributes.addFlashAttribute("errorMessage", "Message not found or access denied.");
            return "redirect:/mail/inbox";
        }
        EmailMessage message = found.get();
        populateSidebarMetrics(model, currentUser, message.getFolder());
        model.addAttribute("message", message);
        model.addAttribute("decryptedBody", mailService.decryptBody(message));
        model.addAttribute("currentUser", currentUser);
        return "mail/detail";
    }

    @PostMapping("/message/{id}/delete")
    public String deleteMessage(
            @PathVariable Long id,
            Authentication authentication,
            RedirectAttributes redirectAttributes
    ) {
        UserAccount currentUser = requireUser(authentication);
        boolean deleted = mailService.moveToTrashOrDelete(currentUser, id);
        if (deleted) {
            redirectAttributes.addFlashAttribute("statusMessage", "Message updated.");
        } else {
            redirectAttributes.addFlashAttribute("errorMessage", "Message not found or access denied.");
        }
        return "redirect:/mail/inbox";
    }

    private UserAccount requireUser(Authentication authentication) {
        return userService.findByEmail(authentication.getName())
                .orElseThrow(() -> new IllegalStateException("Authenticated user not found."));
    }

    private MailFolder parseFolder(String name) {
        return switch (name.toLowerCase()) {
            case "sent" -> MailFolder.SENT;
            case "trash" -> MailFolder.TRASH;
            default -> MailFolder.INBOX;
        };
    }

    private void populateSidebarMetrics(Model model, UserAccount user, MailFolder activeFolder) {
        model.addAttribute("activeFolder", activeFolder != null ? activeFolder.name().toLowerCase() : "compose");
        model.addAttribute("unreadInboxCount", mailService.unreadInboxCount(user));
        model.addAttribute("sentCount", mailService.folderCount(user, MailFolder.SENT));
        model.addAttribute("trashCount", mailService.folderCount(user, MailFolder.TRASH));
    }
}
