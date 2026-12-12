package com.meridian.supplychain.controller;

import com.meridian.supplychain.model.OrderStatus;
import com.meridian.supplychain.model.Product;
import com.meridian.supplychain.service.FeedbackService;
import com.meridian.supplychain.service.OrderService;
import com.meridian.supplychain.service.ProductService;
import jakarta.validation.Valid;
import org.springframework.stereotype.Controller;
import org.springframework.ui.Model;
import org.springframework.validation.BindingResult;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.servlet.mvc.support.RedirectAttributes;

@Controller
@RequestMapping("/admin")
public class AdminController {

    private final ProductService productService;
    private final OrderService orderService;
    private final FeedbackService feedbackService;

    public AdminController(
            ProductService productService,
            OrderService orderService,
            FeedbackService feedbackService) {
        this.productService = productService;
        this.orderService = orderService;
        this.feedbackService = feedbackService;
    }

    @GetMapping("/dashboard")
    public String dashboard(Model model) {
        model.addAttribute("totalProducts", productService.findAllProducts().size());
        model.addAttribute("lowStockProducts", productService.findLowStockProducts());
        model.addAttribute("pendingOrders", orderService.findAllOrders(OrderStatus.PENDING));
        model.addAttribute("pendingCount", orderService.countPendingOrders());
        model.addAttribute("openFeedbackCount", feedbackService.countOpenFeedback());
        return "admin/dashboard";
    }

    @GetMapping("/products")
    public String listProducts(Model model) {
        model.addAttribute("products", productService.findAllProducts());
        return "admin/products";
    }

    @GetMapping("/products/new")
    public String newProductForm(Model model) {
        model.addAttribute("product", new Product());
        model.addAttribute("categories", ProductService.CATEGORIES);
        model.addAttribute("isEdit", false);
        return "admin/product-form";
    }

    @PostMapping("/products")
    public String createProduct(
            @Valid @ModelAttribute("product") Product product,
            BindingResult bindingResult,
            Model model,
            RedirectAttributes redirectAttributes) {
        if (bindingResult.hasErrors()) {
            model.addAttribute("categories", ProductService.CATEGORIES);
            model.addAttribute("isEdit", false);
            return "admin/product-form";
        }
        try {
            productService.createProduct(product);
            redirectAttributes.addFlashAttribute("successMessage", "Product added to inventory.");
            return "redirect:/admin/products";
        } catch (IllegalArgumentException ex) {
            model.addAttribute("errorMessage", ex.getMessage());
            model.addAttribute("categories", ProductService.CATEGORIES);
            model.addAttribute("isEdit", false);
            return "admin/product-form";
        }
    }

    @GetMapping("/products/{id}/edit")
    public String editProductForm(@PathVariable Long id, Model model) {
        model.addAttribute("product", productService.getByIdOrThrow(id));
        model.addAttribute("categories", ProductService.CATEGORIES);
        model.addAttribute("isEdit", true);
        return "admin/product-form";
    }

    @PostMapping("/products/{id}")
    public String updateProduct(
            @PathVariable Long id,
            @Valid @ModelAttribute("product") Product product,
            BindingResult bindingResult,
            Model model,
            RedirectAttributes redirectAttributes) {
        if (bindingResult.hasErrors()) {
            product.setId(id);
            model.addAttribute("categories", ProductService.CATEGORIES);
            model.addAttribute("isEdit", true);
            return "admin/product-form";
        }
        try {
            productService.updateProduct(id, product);
            redirectAttributes.addFlashAttribute("successMessage", "Product updated successfully.");
            return "redirect:/admin/products";
        } catch (IllegalArgumentException ex) {
            product.setId(id);
            model.addAttribute("errorMessage", ex.getMessage());
            model.addAttribute("categories", ProductService.CATEGORIES);
            model.addAttribute("isEdit", true);
            return "admin/product-form";
        }
    }

    @PostMapping("/products/{id}/restock")
    public String restockProduct(
            @PathVariable Long id,
            @RequestParam(defaultValue = "25") int amount,
            RedirectAttributes redirectAttributes) {
        productService.restock(id, amount);
        redirectAttributes.addFlashAttribute("successMessage", "Restocked +" + amount + " units.");
        return "redirect:/admin/products";
    }

    @PostMapping("/products/{id}/delete")
    public String deleteProduct(@PathVariable Long id, RedirectAttributes redirectAttributes) {
        try {
            productService.deleteProduct(id);
            redirectAttributes.addFlashAttribute("successMessage", "Product deleted.");
        } catch (Exception ex) {
            redirectAttributes.addFlashAttribute(
                    "errorMessage", "Cannot delete a product referenced by existing orders. Deactivate it instead.");
        }
        return "redirect:/admin/products";
    }

    @GetMapping("/orders")
    public String listOrders(
            @RequestParam(required = false) OrderStatus status,
            Model model) {
        model.addAttribute("orders", orderService.findAllOrders(status));
        model.addAttribute("statuses", OrderStatus.values());
        model.addAttribute("selectedStatus", status);
        return "admin/orders";
    }

    @PostMapping("/orders/{id}/status")
    public String updateOrderStatus(
            @PathVariable Long id,
            @RequestParam OrderStatus status,
            @RequestParam(required = false, defaultValue = "") String trackingCode,
            RedirectAttributes redirectAttributes) {
        orderService.adminUpdateOrderStatus(id, status, trackingCode);
        redirectAttributes.addFlashAttribute("successMessage", "Order status updated to " + status + ".");
        return "redirect:/admin/orders";
    }

    @GetMapping("/feedback")
    public String listFeedback(
            @RequestParam(required = false) Boolean resolved,
            Model model) {
        model.addAttribute("feedbackList", feedbackService.findAllFeedback(resolved));
        model.addAttribute("selectedResolved", resolved);
        return "admin/feedback";
    }

    @PostMapping("/feedback/{id}/respond")
    public String respondToFeedback(
            @PathVariable Long id,
            @RequestParam(required = false, defaultValue = "") String adminResponse,
            @RequestParam(defaultValue = "false") boolean resolved,
            RedirectAttributes redirectAttributes) {
        feedbackService.respondToFeedback(id, adminResponse, resolved);
        redirectAttributes.addFlashAttribute("successMessage", "Quality feedback response saved.");
        return "redirect:/admin/feedback";
    }
}
