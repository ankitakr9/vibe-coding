package com.meridian.supplychain.service;

import com.meridian.supplychain.model.Product;
import com.meridian.supplychain.repository.ProductRepository;
import java.util.List;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class ProductService {

    public static final List<String> CATEGORIES = List.of(
            "Hydraulics",
            "Motion & Drives",
            "Automation",
            "Sensors",
            "Fasteners & Hardware",
            "Safety & PPE"
    );

    private final ProductRepository productRepository;

    public ProductService(ProductRepository productRepository) {
        this.productRepository = productRepository;
    }

    public List<Product> findAllProducts() {
        return productRepository.findAllByOrderByNameAsc();
    }

    public List<Product> searchActiveCatalog(String keyword, String category) {
        String kw = keyword != null ? keyword.trim() : "";
        String cat = category != null && !category.equals("All") ? category.trim() : "";
        return productRepository.searchActiveCatalog(kw, cat);
    }

    public List<Product> findLowStockProducts() {
        return productRepository.findLowStockProducts();
    }

    public Product getByIdOrThrow(Long id) {
        return productRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Product not found."));
    }

    @Transactional
    public Product createProduct(Product product) {
        if (productRepository.existsBySkuIgnoreCase(product.getSku())) {
            throw new IllegalArgumentException("A product with SKU " + product.getSku() + " already exists.");
        }
        return productRepository.save(product);
    }

    @Transactional
    public Product updateProduct(Long id, Product updated) {
        Product existing = getByIdOrThrow(id);
        if (!existing.getSku().equalsIgnoreCase(updated.getSku())
                && productRepository.existsBySkuIgnoreCase(updated.getSku())) {
            throw new IllegalArgumentException("SKU " + updated.getSku() + " is already in use.");
        }

        existing.setSku(updated.getSku());
        existing.setName(updated.getName());
        existing.setCategory(updated.getCategory());
        existing.setSupplier(updated.getSupplier());
        existing.setWarehouseLocation(updated.getWarehouseLocation());
        existing.setDescription(updated.getDescription());
        existing.setUnitPrice(updated.getUnitPrice());
        existing.setStockQuantity(updated.getStockQuantity());
        existing.setReorderLevel(updated.getReorderLevel());
        existing.setActive(updated.isActive());
        return productRepository.save(existing);
    }

    @Transactional
    public void restock(Long productId, int delta) {
        if (delta <= 0) {
            throw new IllegalArgumentException("Restock amount must be positive.");
        }
        Product product = productRepository.findByIdForUpdate(productId)
                .orElseThrow(() -> new IllegalArgumentException("Product not found."));
        product.setStockQuantity(product.getStockQuantity() + delta);
        productRepository.save(product);
    }

    @Transactional
    public void deleteProduct(Long id) {
        Product existing = getByIdOrThrow(id);
        productRepository.delete(existing);
    }
}
