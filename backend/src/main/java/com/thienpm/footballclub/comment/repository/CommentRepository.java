package com.thienpm.footballclub.comment.repository;

import com.thienpm.footballclub.comment.entity.Comment;
import com.thienpm.footballclub.comment.enums.CommentStatus;
import jakarta.persistence.LockModeType;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDateTime;
import java.util.Collection;
import java.util.List;
import java.util.Optional;

public interface CommentRepository extends JpaRepository<Comment, Long> {

    /**
     * Bình luận gốc (mới nhất trước), phân trang theo cursor.
     * Gốc bị che nhưng còn trả lời VISIBLE vẫn được liệt kê làm placeholder.
     */
    @Query("""
            SELECT c FROM Comment c
            JOIN FETCH c.author
            WHERE c.media.id = :mediaId
              AND c.parentComment IS NULL
              AND (c.status IN :statuses
                   OR EXISTS (SELECT 1 FROM Comment r
                              WHERE r.parentComment = c AND r.status = :visible))
              AND (
                    :cursorCreatedAt IS NULL
                    OR c.createdAt < :cursorCreatedAt
                    OR (c.createdAt = :cursorCreatedAt AND c.id < :cursorId)
              )
            ORDER BY c.createdAt DESC, c.id DESC
            """)
    List<Comment> findNextRoots(
            @Param("mediaId") Long mediaId,
            @Param("statuses") Collection<CommentStatus> statuses,
            @Param("visible") CommentStatus visible,
            @Param("cursorCreatedAt") LocalDateTime cursorCreatedAt,
            @Param("cursorId") Long cursorId,
            Pageable pageable
    );

    /** Trả lời của một bình luận gốc (cũ nhất trước), phân trang theo cursor. */
    @Query("""
            SELECT c FROM Comment c
            JOIN FETCH c.author
            LEFT JOIN FETCH c.replyToUser
            WHERE c.parentComment.id = :parentId
              AND c.media.id = :mediaId
              AND c.status IN :statuses
              AND (
                    :cursorCreatedAt IS NULL
                    OR c.createdAt > :cursorCreatedAt
                    OR (c.createdAt = :cursorCreatedAt AND c.id > :cursorId)
              )
            ORDER BY c.createdAt ASC, c.id ASC
            """)
    List<Comment> findNextReplies(
            @Param("parentId") Long parentId,
            @Param("mediaId") Long mediaId,
            @Param("statuses") Collection<CommentStatus> statuses,
            @Param("cursorCreatedAt") LocalDateTime cursorCreatedAt,
            @Param("cursorId") Long cursorId,
            Pageable pageable
    );


    /** Đếm số trả lời theo từng gốc: mỗi dòng {parentId, count}. */
    @Query("""
            SELECT c.parentComment.id, COUNT(c) FROM Comment c
            WHERE c.parentComment.id IN :parentIds
              AND c.status IN :statuses
            GROUP BY c.parentComment.id
            """)
    List<Object[]> countRepliesByParent(
            @Param("parentIds") Collection<Long> parentIds,
            @Param("statuses") Collection<CommentStatus> statuses
    );

    @Query("SELECT c FROM Comment c JOIN FETCH c.author LEFT JOIN FETCH c.replyToUser "
            + "WHERE c.id = :id AND c.media.id = :mediaId")
    Optional<Comment> findByIdAndMedia(@Param("id") Long id, @Param("mediaId") Long mediaId);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT c FROM Comment c WHERE c.id = :id")
    Optional<Comment> findByIdForUpdate(@Param("id") Long id);
}