package com.thienpm.footballclub.event.service;

import com.thienpm.footballclub.event.enums.EventStatus;
import com.thienpm.footballclub.event.repository.EventRepository;
import com.thienpm.footballclub.match.enums.MatchStatus;
import com.thienpm.footballclub.match.repository.MatchRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;

@Component
@RequiredArgsConstructor
public class EventStatusScheduler {

    private final EventRepository eventRepository;
    private final MatchRepository matchRepository;

    @Scheduled(fixedDelayString = "${app.status-check-interval-ms:60000}")
    @Transactional
    public void startDueItems() {
        LocalDateTime now = LocalDateTime.now();
        eventRepository.startDueEvents(EventStatus.UPCOMING, EventStatus.ONGOING, now);
        matchRepository.startDueMatches(MatchStatus.SCHEDULED, MatchStatus.ONGOING, now);
    }
}
