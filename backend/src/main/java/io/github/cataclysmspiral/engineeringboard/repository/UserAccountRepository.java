package io.github.cataclysmspiral.engineeringboard.repository;

import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import io.github.cataclysmspiral.engineeringboard.model.UserAccount;

/**
 * UserAccountRepository provides database access for registered user accounts.
 *
 * Authentication uses normalized email addresses, so account lookup and
 * duplicate checks can use the stored lowercase email value directly.
 */
public interface UserAccountRepository extends JpaRepository<UserAccount, Long> {

    /**
     * Finds a registered account by its normalized email address.
     *
     * @param email normalized email address
     * @return the matching account, or Optional.empty() when no account exists
     */
    Optional<UserAccount> findByEmail(String email);

    /**
     * Checks whether an account already uses the normalized email address.
     *
     * @param email normalized email address
     * @return true when the email is already registered
     */
    boolean existsByEmail(String email);
}
