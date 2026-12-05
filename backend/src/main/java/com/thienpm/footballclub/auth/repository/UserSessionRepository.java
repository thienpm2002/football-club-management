package com.thienpm.footballclub.auth.repository;

import com.thienpm.footballclub.auth.entity.UserSession;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface UserSessionRepository extends JpaRepository<UserSession, Long> {

    Optional<UserSession> findByIdAndUser_Id(Long id, Long userId);

    List<UserSession> findAllByUser_Id(Long userId);
}
