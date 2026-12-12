package com.meridian.supplychain.config;

import com.meridian.supplychain.model.Product;
import com.meridian.supplychain.model.Role;
import com.meridian.supplychain.model.User;
import com.meridian.supplychain.repository.ProductRepository;
import com.meridian.supplychain.repository.UserRepository;
import java.math.BigDecimal;
import java.util.List;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

@Component
public class DataInitializer implements CommandLineRunner {

    private final UserRepository userRepository;
    private final ProductRepository productRepository;
    private final PasswordEncoder passwordEncoder;

    @Value("${app.seed.admin-email}")
    private String adminEmail;

    @Value("${app.seed.admin-password}")
    private String adminPassword;

    @Value("${app.seed.buyer-email}")
    private String buyerEmail;

    @Value("${app.seed.buyer-password}")
    private String buyerPassword;

    public DataInitializer(
            UserRepository userRepository,
            ProductRepository productRepository,
            PasswordEncoder passwordEncoder) {
        this.userRepository = userRepository;
        this.productRepository = productRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Override
    public void run(String... args) {
        if (userRepository.count() == 0) {
            User admin = new User();
            admin.setEmail(adminEmail);
            admin.setPasswordHash(passwordEncoder.encode(adminPassword));
            admin.setDisplayName("Operations Admin");
            admin.setDepartment("Supply Operations");
            admin.setRole(Role.ROLE_ADMIN);

            User buyer = new User();
            buyer.setEmail(buyerEmail);
            buyer.setPasswordHash(passwordEncoder.encode(buyerPassword));
            buyer.setDisplayName("Plant Buyer");
            buyer.setDepartment("Procurement");
            buyer.setRole(Role.ROLE_USER);

            userRepository.saveAll(List.of(admin, buyer));
        }

        if (productRepository.count() == 0) {
            Product p1 = new Product();
            p1.setSku("HV-CM24-SS");
            p1.setName("350-Bar CNC Hydraulic Manifold Valve");
            p1.setCategory("Hydraulics");
            p1.setSupplier("Bauer Fluid Systems GmbH");
            p1.setWarehouseLocation("WH-A / Aisle 03-B");
            p1.setDescription("AISI 316L stainless steel 6-port hydraulic distribution block rated for 350 bar.");
            p1.setUnitPrice(new BigDecimal("485.00"));
            p1.setStockQuantity(42);
            p1.setReorderLevel(12);
            p1.setActive(true);

            Product p2 = new Product();
            p2.setSku("MD-BDS408-24V");
            p2.setName("Brushless Industrial Servo Motor 150W");
            p2.setCategory("Motion & Drives");
            p2.setSupplier("Axim Dynamics Corp");
            p2.setWarehouseLocation("WH-A / Aisle 07-C");
            p2.setDescription("IP65 sealed 24V DC brushless servo actuator with anodized housing.");
            p2.setUnitPrice(new BigDecimal("320.50"));
            p2.setStockQuantity(18);
            p2.setReorderLevel(15);
            p2.setActive(true);

            Product p3 = new Product();
            p3.setSku("AU-PLC24-RCE");
            p3.setName("DIN-Rail Programmable Logic Controller");
            p3.setCategory("Automation");
            p3.setSupplier("Nordic Control Instruments");
            p3.setWarehouseLocation("WH-B / Rack 02-A");
            p3.setDescription("8-input / 4-relay output industrial PLC with Ethernet interface and diagnostic display.");
            p3.setUnitPrice(new BigDecimal("265.00"));
            p3.setStockQuantity(9);
            p3.setReorderLevel(10);
            p3.setActive(true);

            Product p4 = new Product();
            p4.setSku("SN-IRPT-1000");
            p4.setName("Infrared Thermal & Pressure Probe");
            p4.setCategory("Sensors");
            p4.setSupplier("Kestrel Precision Metrology");
            p4.setWarehouseLocation("WH-B / Bay 04-D");
            p4.setDescription("IP67 stainless dual-channel thermal/pressure transducer with shielded braided cable.");
            p4.setUnitPrice(new BigDecimal("178.75"));
            p4.setStockQuantity(64);
            p4.setReorderLevel(20);
            p4.setActive(true);

            productRepository.saveAll(List.of(p1, p2, p3, p4));
        }
    }
}
