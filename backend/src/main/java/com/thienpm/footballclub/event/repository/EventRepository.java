package com.thienpm.footballclub.event.repository;

import com.thienpm.footballclub.event.entity.Event;
import com.thienpm.footballclub.event.enums.EventStatus;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.*;
import org.springframework.data.repository.query.Param;

import java.time.LocalDateTime;
import java.util.Optional;

public interface EventRepository
        extends JpaRepository<Event, Long>, JpaSpecificationExecutor<Event> {

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT e FROM Event e WHERE e.id = :id")
    Optional<Event> findByIdForUpdate(@Param("id") Long id);

    @Modifying
    @Query("UPDATE Event e SET e.status = :to WHERE e.status = :from AND e.startAt <= :now")
    int startDueEvents(@Param("from") EventStatus from, @Param("to") EventStatus to,
                       @Param("now") LocalDateTime now);
}
