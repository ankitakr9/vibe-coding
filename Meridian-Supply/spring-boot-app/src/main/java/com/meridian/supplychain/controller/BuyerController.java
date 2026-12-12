package com.meridian.supplychain.controller;

import com.meridian.supplychain.model.GoodsCondition;
import com.meridian.supplychain.model.SupplyOrder;
import com.meridian.supplychain.model.User;
import com.meridian.supplychain.service.FeedbackService;
import com.meridian.supplychain.service.OrderService;
import com.meridian.supplychain.service.ProductService;
import com.meridian.supplychain.service.UserService;
import java.security.Principal;
import org.springframework.stereotype.Controller;
import org.springframework.ui.Model;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.servlet.mvc.support.RedirectAttributes;

@Controller
@RequestMapping("/buyer")
public class BuyerController {

    private final ProductService productService;
    private final OrderService orderService;
    private final FeedbackService feedbackService;
    private final UserService userService;

    public BuyerController(
            ProductService productService,
            OrderService orderService,
            FeedbackService feedbackService,
            UserService userService) {
        this.productService = productService;
        this.orderService = orderService;
        this.feedbackService = feedbackService;
        this.userService = userService;
    }

    @GetMapping("/catalog")
    public String catalog(
            @RequestParam(required = false, defaultValue = "") String keyword,
            @RequestParam(required = false, defaultValue = "All") String category,
            Model model) {
        model.addAttribute("products", productService.searchActiveCatalog(keyword, category));
        model.addAttribute("categories", ProductService.CATEGORIES);
        model.addAttribute("keyword", keyword);
        model.addAttribute("selectedCategory", category);
        return "buyer/catalog";
    }

    @PostMapping("/orders/place")
    public String placeOrder(
            @RequestParam Long productId,
            @RequestParam int quantity,
            @RequestParam String shippingAddress,
            @RequestParam(required = false, defaultValue = "") String notes,
            Principal principal,
            RedirectAttributes redirectAttributes) {
        try {
            User buyer = userService.getByEmailOrThrow(principal.getName());
            SupplyOrder created = orderService.placeOrder(buyer, productId, quantity, shippingAddress, notes);
            redirectAttributes.addFlashAttribute(
                    "successMessage", "Order " + created.getOrderNumber() + " placed successfully.");
            return "redirect:/buyer/orders";
        } catch (IllegalArgumentException | IllegalStateException ex) {
            redirectAttributes.addFlashAttribute("errorMessage", ex.getMessage());
            return "redirect:/buyer/catalog";
        }
    }

    @GetMapping("/orders")
    public String myOrders(Principal principal, Model model) {
        User buyer = userService.getByEmailOrThrow(principal.getName());
        model.addAttribute("orders", orderService.findOrdersForBuyer(buyer.getId()));
        return "buyer/orders";
    }

    @PostMapping("/orders/{id}/cancel")
    public String cancelOrder(
            @PathVariable Long id,
            Principal principal,
            RedirectAttributes redirectAttributes) {
        try {
            User buyer = userService.getByEmailOrThrow(principal.getName());
            orderService.cancelPendingOrderByBuyer(id, buyer);
            redirectAttributes.addFlashAttribute("successMessage", "Order cancelled and stock restored.");
        } catch (Exception ex) {
            redirectAttributes.addFlashAttribute("errorMessage", ex.getMessage());
        }
        return "redirect:/buyer/orders";
    }

    @GetMapping("/orders/{id}/feedback")
    public String feedbackForm(@PathVariable Long id, Principal principal, Model model, RedirectAttributes ra) {
        User buyer = userService.getByEmailOrThrow(principal.getName());
        SupplyOrder order = orderService.getDetailedOrderOrThrow(id);
        if (!order.getBuyer().getId().equals(buyer.getId())) {
            ra.addFlashAttribute("errorMessage", "Access denied for this order.");
            return "redirect:/buyer/orders";
        }
        model.addAttribute("order", order);
        model.addAttribute("conditions", GoodsCondition.values());
        return "buyer/feedback-form";
    }

    @PostMapping("/orders/{id}/feedback")
    public String submitFeedback(
            @PathVariable Long id,
            @RequestParam int rating,
            @RequestParam GoodsCondition condition,
            @RequestParam String comment,
            Principal principal,
            RedirectAttributes redirectAttributes) {
        try {
            User buyer = userService.getByEmailOrThrow(principal.getName());
            feedbackService.submitFeedback(id, buyer, rating, condition, comment);
            redirectAttributes.addFlashAttribute("successMessage", "Received-goods feedback recorded.");
        } catch (Exception ex) {
            redirectAttributes.addFlashAttribute("errorMessage", ex.getMessage());
        }
        return "redirect:/buyer/orders";
    }
}
