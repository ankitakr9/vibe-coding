package com.officevpn.security;

import javax.crypto.Cipher;
import javax.crypto.KeyGenerator;
import javax.crypto.SecretKey;
import javax.crypto.spec.GCMParameterSpec;
import javax.crypto.spec.SecretKeySpec;
import java.nio.charset.StandardCharsets;
import java.security.GeneralSecurityException;
import java.security.KeyFactory;
import java.security.KeyPair;
import java.security.KeyPairGenerator;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.PrivateKey;
import java.security.PublicKey;
import java.security.SecureRandom;
import java.security.spec.X509EncodedKeySpec;
import java.util.Base64;

/**
 * Pure Core Java cryptographic helper built strictly with javax.crypto and java.security.
 *
 * Algorithms implemented:
 *  - RSA-2048 (OAEP with SHA-256) for exchanging per-session symmetric keys
 *  - AES-256-GCM (random 12-byte IV, 128-bit auth tag) for tunnel traffic
 *  - Salted SHA-256 with constant-time equality for password storage/verification
 *  - SHA-256 hex digests for packet integrity metadata
 */
public final class EncryptionUtil {
    private static final String RSA_TRANSFORMATION = "RSA/ECB/OAEPWithSHA-256AndMGF1Padding";
    private static final String AES_TRANSFORMATION = "AES/GCM/NoPadding";
    private static final int RSA_KEY_SIZE = 2048;
    private static final int AES_KEY_SIZE = 256;
    private static final int GCM_IV_BYTES = 12;
    private static final int GCM_TAG_BITS = 128;
    private static final int SALT_BYTES = 16;
    private static final SecureRandom SECURE_RANDOM = new SecureRandom();

    private EncryptionUtil() {
    }

    /** Result of encrypting a plaintext payload with AES-256-GCM. */
    public record EncryptedPayload(String ivBase64, String ciphertextBase64, String sha256DigestHex) {
    }

    /** Generates a fresh RSA-2048 key pair for the VPN server. */
    public static KeyPair generateRsaKeyPair() throws GeneralSecurityException {
        KeyPairGenerator generator = KeyPairGenerator.getInstance("RSA");
        generator.initialize(RSA_KEY_SIZE, SECURE_RANDOM);
        return generator.generateKeyPair();
    }

    public static String encodePublicKey(PublicKey publicKey) {
        return Base64.getEncoder().encodeToString(publicKey.getEncoded());
    }

    public static PublicKey decodePublicKey(String base64Key) throws GeneralSecurityException {
        byte[] decoded = Base64.getDecoder().decode(base64Key);
        X509EncodedKeySpec spec = new X509EncodedKeySpec(decoded);
        return KeyFactory.getInstance("RSA").generatePublic(spec);
    }

    /** Generates a fresh 256-bit AES session key. */
    public static SecretKey generateAesSessionKey() throws NoSuchAlgorithmException {
        KeyGenerator keyGen = KeyGenerator.getInstance("AES");
        keyGen.init(AES_KEY_SIZE, SECURE_RANDOM);
        return keyGen.generateKey();
    }

    /** Wraps (encrypts) an AES session key using the server's RSA-2048 public key. */
    public static String wrapAesKey(SecretKey aesKey, PublicKey serverPublicKey) throws GeneralSecurityException {
        Cipher cipher = Cipher.getInstance(RSA_TRANSFORMATION);
        cipher.init(Cipher.ENCRYPT_MODE, serverPublicKey, SECURE_RANDOM);
        byte[] wrapped = cipher.doFinal(aesKey.getEncoded());
        return Base64.getEncoder().encodeToString(wrapped);
    }

    /** Unwraps (decrypts) an AES session key using the server's RSA-2048 private key. */
    public static SecretKey unwrapAesKey(String wrappedBase64, PrivateKey serverPrivateKey) throws GeneralSecurityException {
        Cipher cipher = Cipher.getInstance(RSA_TRANSFORMATION);
        cipher.init(Cipher.DECRYPT_MODE, serverPrivateKey);
        byte[] keyBytes = cipher.doFinal(Base64.getDecoder().decode(wrappedBase64));
        return new SecretKeySpec(keyBytes, "AES");
    }

    /** Encrypts UTF-8 text using AES-256-GCM with a unique random 12-byte IV. */
    public static EncryptedPayload encryptAesGcm(String plaintext, SecretKey key) throws GeneralSecurityException {
        byte[] iv = new byte[GCM_IV_BYTES];
        SECURE_RANDOM.nextBytes(iv);

        Cipher cipher = Cipher.getInstance(AES_TRANSFORMATION);
        GCMParameterSpec spec = new GCMParameterSpec(GCM_TAG_BITS, iv);
        cipher.init(Cipher.ENCRYPT_MODE, key, spec);

        byte[] ciphertext = cipher.doFinal(plaintext.getBytes(StandardCharsets.UTF_8));
        String ivB64 = Base64.getEncoder().encodeToString(iv);
        String cipherB64 = Base64.getEncoder().encodeToString(ciphertext);
        String digest = sha256Hex(ciphertext);
        return new EncryptedPayload(ivB64, cipherB64, digest);
    }

    /** Decrypts an AES-256-GCM payload and verifies its authentication tag. */
    public static String decryptAesGcm(String ivBase64, String ciphertextBase64, SecretKey key) throws GeneralSecurityException {
        byte[] iv = Base64.getDecoder().decode(ivBase64);
        byte[] ciphertext = Base64.getDecoder().decode(ciphertextBase64);

        Cipher cipher = Cipher.getInstance(AES_TRANSFORMATION);
        GCMParameterSpec spec = new GCMParameterSpec(GCM_TAG_BITS, iv);
        cipher.init(Cipher.DECRYPT_MODE, key, spec);

        byte[] plaintextBytes = cipher.doFinal(ciphertext);
        return new String(plaintextBytes, StandardCharsets.UTF_8);
    }

    /** Generates a 16-byte cryptographic random salt encoded as Base64. */
    public static String generateSalt() {
        byte[] salt = new byte[SALT_BYTES];
        SECURE_RANDOM.nextBytes(salt);
        return Base64.getEncoder().encodeToString(salt);
    }

    /** Computes Base64(SHA-256(saltBytes || passwordUtf8)). */
    public static String hashPassword(String password, String saltBase64) throws NoSuchAlgorithmException {
        MessageDigest digest = MessageDigest.getInstance("SHA-256");
        digest.update(Base64.getDecoder().decode(saltBase64));
        byte[] hashed = digest.digest(password.getBytes(StandardCharsets.UTF_8));
        return Base64.getEncoder().encodeToString(hashed);
    }

    /** Verifies a password using constant-time byte comparison to prevent timing leaks. */
    public static boolean verifyPassword(String password, String saltBase64, String expectedHashBase64)
            throws NoSuchAlgorithmException {
        String actualHash = hashPassword(password, saltBase64);
        byte[] actual = actualHash.getBytes(StandardCharsets.UTF_8);
        byte[] expected = expectedHashBase64.getBytes(StandardCharsets.UTF_8);
        return MessageDigest.isEqual(actual, expected);
    }

    /** Computes lowercase hexadecimal SHA-256 digest of raw bytes. */
    public static String sha256Hex(byte[] data) throws NoSuchAlgorithmException {
        MessageDigest digest = MessageDigest.getInstance("SHA-256");
        byte[] hash = digest.digest(data);
        StringBuilder sb = new StringBuilder(hash.length * 2);
        for (byte b : hash) {
            sb.append(String.format("%02x", b));
        }
        return sb.toString();
    }

    /** Computes SHA-256 digest of a UTF-8 string. */
    public static String sha256Hex(String text) throws NoSuchAlgorithmException {
        return sha256Hex(text.getBytes(StandardCharsets.UTF_8));
    }
}
