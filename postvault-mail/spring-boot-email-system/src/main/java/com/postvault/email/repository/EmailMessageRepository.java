package com.postvault.email.repository;

import com.postvault.email.model.EmailMessage;
import com.postvault.email.model.MailFolder;
import com.postvault.email.model.UserAccount;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface EmailMessageRepository extends JpaRepository<EmailMessage, Long> {

    List<EmailMessage> findByOwnerAndFolderOrderBySentOrReceivedAtDesc(UserAccount owner, MailFolder folder);

    Optional<EmailMessage> findByIdAndOwner(Long id, UserAccount owner);

    boolean existsByOwnerAndMessageUid(UserAccount owner, String messageUid);

    long countByOwnerAndFolderAndReadFalse(UserAccount owner, MailFolder folder);

    long countByOwnerAndFolder(UserAccount owner, MailFolder folder);

    @Query("""
        SELECT e FROM EmailMessage e
        WHERE e.owner = :owner
          AND e.folder = :folder
          AND (
              LOWER(e.subject) LIKE LOWER(CONCAT('%', :query, '%'))
              OR LOWER(e.senderAddress) LIKE LOWER(CONCAT('%', :query, '%'))
              OR LOWER(e.recipientAddress) LIKE LOWER(CONCAT('%', :query, '%'))
          )
        ORDER BY e.sentOrReceivedAt DESC
        """)
    List<EmailMessage> searchFolder(
            @Param("owner") UserAccount owner,
            @Param("folder") MailFolder folder,
            @Param("query") String query
    );
}
