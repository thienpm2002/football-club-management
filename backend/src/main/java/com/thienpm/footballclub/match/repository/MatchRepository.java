package com.thienpm.footballclub.match.repository;

import com.thienpm.footballclub.match.entity.Match;
import com.thienpm.footballclub.match.enums.MatchStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDateTime;
import java.util.Collection;
import java.util.List;
import java.util.Optional;

public interface MatchRepository
        extends JpaRepository<Match, Long>, JpaSpecificationExecutor<Match> {

    @Query("SELECT m.event.id FROM FootballMatch m WHERE m.id = :id")
    Optional<Long> findEventIdById(@Param("id") Long id);

    @Modifying
    @Query("UPDATE FootballMatch m SET m.status = :to WHERE m.status = :from AND m.startAt <= :now")
    int startDueMatches(@Param("from") MatchStatus from, @Param("to") MatchStatus to,
                        @Param("now") LocalDateTime now);

    boolean existsByEvent_IdAndStatusIn(Long eventId, Collection<MatchStatus> statuses);

    List<Match> findAllByEvent_IdAndStatusIn(Long eventId, Collection<MatchStatus> statuses);

    List<Match> findAllByEvent_IdAndStatusNot(Long eventId, MatchStatus status);
}
