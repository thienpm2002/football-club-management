package com.thienpm.footballclub.audit.repository;

import com.thienpm.footballclub.audit.entity.AuditRecord;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

public interface AuditRecordRepository
        extends JpaRepository<AuditRecord, Long> {

    @EntityGraph(attributePaths = "actor")
    @Query("SELECT a FROM AuditRecord a")
    Page<AuditRecord> findAllWithActor(Pageable pageable);
}
