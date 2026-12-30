package com.thienpm.footballclub.comment.service;

import com.thienpm.footballclub.audit.dto.AuditTargetSnapshot;
import com.thienpm.footballclub.audit.enums.AuditAction;
import com.thienpm.footballclub.audit.enums.AuditTargetType;
import com.thienpm.footballclub.audit.service.AuditRecordService;
import com.thienpm.footballclub.comment.dto.CommentCursorRequest;
import com.thienpm.footballclub.comment.dto.CommentListResponse;
import com.thienpm.footballclub.comment.dto.CommentModerationRequest;
import com.thienpm.footballclub.comment.dto.CommentResponse;
import com.thienpm.footballclub.comment.dto.CreateCommentRequest;
import com.thienpm.footballclub.comment.entity.Comment;
import com.thienpm.footballclub.comment.enums.CommentStatus;
import com.thienpm.footballclub.comment.repository.CommentRepository;
import com.thienpm.footballclub.common.enums.BusinessErrorCode;
import com.thienpm.footballclub.common.exception.BusinessException;
import com.thienpm.footballclub.finance.service.FinanceAccessPolicy;
import com.thienpm.footballclub.match.entity.Match;
import com.thienpm.footballclub.media.entity.Media;
import com.thienpm.footballclub.media.enums.ModerationStatus;
import com.thienpm.footballclub.media.enums.UploadStatus;
import com.thienpm.footballclub.media.service.MediaService;
import com.thienpm.footballclub.membership.enums.MembershipStatus;
import com.thienpm.footballclub.membership.repository.MembershipRepository;
import com.thienpm.footballclub.notification.enums.NotificationResourceType;
import com.thienpm.footballclub.notification.enums.NotificationType;
import com.thienpm.footballclub.notification.service.NotificationService;
import com.thienpm.footballclub.storage.MediaKind;
import com.thienpm.footballclub.user.entity.User;
import com.thienpm.footballclub.user.support.AvatarUrlResolver;
import jakarta.persistence.EntityManager;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.domain.PageRequest;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.ArgumentMatchers.isNull;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.verifyNoMoreInteractions;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class CommentServiceTest {

    private static final Long MEDIA_ID = 10L;
    private static final Long MEMBER_ID = 1L;
    private static final Long MANAGER_ID = 2L;
    private static final LocalDateTime T0 = LocalDateTime.of(2026, 12, 1, 10, 0);

    @Mock private CommentRepository commentRepository;
    @Mock private MembershipRepository membershipRepository;
    @Mock private MediaService mediaService;
    @Mock private AuditRecordService auditRecordService;
    @Mock private NotificationService notificationService;
    @Mock private AvatarUrlResolver avatarUrlResolver;
    @Mock private EntityManager entityManager;
    @Mock private FinanceAccessPolicy accessPolicy;

    @InjectMocks
    private CommentService commentService;

    private User member;
    private User manager;
    private User bob;
    private Media matchVideo;

    @BeforeEach
    void setUp() {
        member = user(MEMBER_ID, "An");
        manager = user(MANAGER_ID, "Quản lý");
        bob = user(3L, "Bình");

        matchVideo = new Media();
        matchVideo.setId(MEDIA_ID);
        matchVideo.setMediaType(MediaKind.VIDEO);
        matchVideo.setMatch(new Match());
        matchVideo.setUploadStatus(UploadStatus.READY);
        matchVideo.setModerationStatus(ModerationStatus.VISIBLE);
    }

    // ==================== Helpers ====================

    private static User user(Long id, String displayName) {
        User user = new User();
        user.setId(id);
        user.setDisplayName(displayName);
        return user;
    }

    private Comment comment(Long id, User author, Comment parent, CommentStatus status) {
        Comment comment = new Comment();
        comment.setId(id);
        comment.setMedia(matchVideo);
        comment.setAuthor(author);
        comment.setParentComment(parent);
        comment.setContent("nội dung " + id);
        comment.setStatus(status);
        comment.setCreatedAt(T0.plusMinutes(id));
        return comment;
    }

    private void assertError(Runnable action, BusinessErrorCode code) {
        assertThatThrownBy(action::run)
                .isInstanceOfSatisfying(BusinessException.class,
                        e -> assertThat(e.getErrorCode()).isEqualTo(code));
    }

    private CommentCursorRequest firstPage(Integer size) {
        return new CommentCursorRequest(size, null, null);
    }

    /** Thành viên ACTIVE bình luận vào video trận đấu hợp lệ. */
    private void stubActiveMemberOnMatchVideo() {
        when(accessPolicy.requireUser(MEMBER_ID)).thenReturn(member);
        when(mediaService.getViewableMedia(MEMBER_ID, MEDIA_ID)).thenReturn(matchVideo);
        when(accessPolicy.isClubManager(member)).thenReturn(false);
        when(membershipRepository.existsByUser_IdAndStatus(MEMBER_ID, MembershipStatus.ACTIVE))
                .thenReturn(true);
    }

    private void stubManagerViewer() {
        when(accessPolicy.requireUser(MANAGER_ID)).thenReturn(manager);
        when(accessPolicy.isClubManager(manager)).thenReturn(true);
    }

    private void stubDeleteActor(User actor, boolean isManager) {
        when(accessPolicy.requireUser(actor.getId())).thenReturn(actor);
        when(accessPolicy.isClubManager(actor)).thenReturn(isManager);
    }

    private void stubLockedComment(Comment comment) {
        when(commentRepository.findByIdForUpdate(comment.getId())).thenReturn(Optional.of(comment));
    }

    private Comment captureSavedComment() {
        ArgumentCaptor<Comment> captor = ArgumentCaptor.forClass(Comment.class);
        verify(commentRepository).saveAndFlush(captor.capture());
        return captor.getValue();
    }

    // ==================== getComments ====================

    @Test
    void getComments_halfCursor_throwsInvalidCursor() {
        assertError(() -> commentService.getComments(null, MEDIA_ID,
                        new CommentCursorRequest(10, T0, null)),
                BusinessErrorCode.INVALID_COMMENT_CURSOR);
        assertError(() -> commentService.getComments(null, MEDIA_ID,
                        new CommentCursorRequest(10, null, 5L)),
                BusinessErrorCode.INVALID_COMMENT_CURSOR);

        verifyNoInteractions(mediaService, commentRepository);
    }

    @Test
    void getComments_imageMedia_throwsNotSupported() {
        matchVideo.setMediaType(MediaKind.IMAGE);
        when(mediaService.getViewableMedia(null, MEDIA_ID)).thenReturn(matchVideo);

        assertError(() -> commentService.getComments(null, MEDIA_ID, firstPage(10)),
                BusinessErrorCode.COMMENT_MEDIA_NOT_SUPPORTED);

        verifyNoInteractions(commentRepository);
    }

    @Test
    void getComments_videoNotAttachedToMatch_throwsNotSupported() {
        matchVideo.setMatch(null);
        when(mediaService.getViewableMedia(null, MEDIA_ID)).thenReturn(matchVideo);

        assertError(() -> commentService.getComments(null, MEDIA_ID, firstPage(10)),
                BusinessErrorCode.COMMENT_MEDIA_NOT_SUPPORTED);
    }

    @Test
    void getComments_anonymous_returnsPageWithCursorReplyCountsAndAvatar() {
        when(mediaService.getViewableMedia(null, MEDIA_ID)).thenReturn(matchVideo);
        when(avatarUrlResolver.resolve(bob)).thenReturn("https://cdn/bob.png");

        Comment c3 = comment(3L, bob, null, CommentStatus.VISIBLE);
        Comment c2 = comment(2L, bob, null, CommentStatus.VISIBLE);
        Comment c1 = comment(1L, bob, null, CommentStatus.VISIBLE);

        // size = 2 → service hỏi size + 1 để biết còn trang sau.
        when(commentRepository.findNextRoots(
                eq(MEDIA_ID), eq(Set.of(CommentStatus.VISIBLE)), eq(CommentStatus.VISIBLE),
                isNull(), isNull(), eq(PageRequest.of(0, 3))))
                .thenReturn(List.of(c3, c2, c1));
        when(commentRepository.countRepliesByParent(
                eq(List.of(3L, 2L)), eq(Set.of(CommentStatus.VISIBLE))))
                .thenReturn(List.<Object[]>of(new Object[]{3L, 4L}));

        CommentListResponse response = commentService.getComments(null, MEDIA_ID, firstPage(2));

        assertThat(response.content()).extracting(CommentResponse::id).containsExactly(3L, 2L);
        assertThat(response.hasNext()).isTrue();
        assertThat(response.nextCursor().id()).isEqualTo(2L);
        assertThat(response.nextCursor().createdAt()).isEqualTo(c2.getCreatedAt());

        CommentResponse first = response.content().getFirst();
        assertThat(first.replyCount()).isEqualTo(4L);
        assertThat(first.canDelete()).isFalse();
        assertThat(first.author().displayName()).isEqualTo("Bình");
        assertThat(first.author().avatarUrl()).isEqualTo("https://cdn/bob.png");
        assertThat(response.content().get(1).replyCount()).isZero();
    }

    @Test
    void getComments_lastPage_hasNoNextCursor() {
        when(mediaService.getViewableMedia(null, MEDIA_ID)).thenReturn(matchVideo);
        Comment c1 = comment(1L, bob, null, CommentStatus.VISIBLE);
        when(commentRepository.findNextRoots(
                eq(MEDIA_ID), any(), eq(CommentStatus.VISIBLE),
                isNull(), isNull(), eq(PageRequest.of(0, 11))))
                .thenReturn(List.of(c1));

        CommentListResponse response = commentService.getComments(null, MEDIA_ID, firstPage(null));

        assertThat(response.hasNext()).isFalse();
        assertThat(response.nextCursor()).isNull();
        assertThat(response.content()).hasSize(1);
    }

    @Test
    void getComments_withCursor_passesCursorToRepository() {
        when(mediaService.getViewableMedia(null, MEDIA_ID)).thenReturn(matchVideo);
        when(commentRepository.findNextRoots(
                eq(MEDIA_ID), any(), eq(CommentStatus.VISIBLE),
                eq(T0), eq(7L), eq(PageRequest.of(0, 6))))
                .thenReturn(List.of());

        commentService.getComments(null, MEDIA_ID, new CommentCursorRequest(5, T0, 7L));

        verify(commentRepository, never()).countRepliesByParent(any(), any());
    }

    @Test
    void getComments_empty_returnsEmptyListWithoutCountingReplies() {
        when(mediaService.getViewableMedia(null, MEDIA_ID)).thenReturn(matchVideo);
        when(commentRepository.findNextRoots(any(), any(), any(), any(), any(), any()))
                .thenReturn(List.of());

        CommentListResponse response = commentService.getComments(null, MEDIA_ID, firstPage(10));

        assertThat(response.content()).isEmpty();
        assertThat(response.hasNext()).isFalse();
        assertThat(response.nextCursor()).isNull();
        verify(commentRepository, never()).countRepliesByParent(any(), any());
    }

    @Test
    void getComments_anonymousViewer_hiddenRootIsMasked() {
        when(mediaService.getViewableMedia(null, MEDIA_ID)).thenReturn(matchVideo);
        Comment hidden = comment(1L, bob, null, CommentStatus.HIDDEN);
        when(commentRepository.findNextRoots(
                eq(MEDIA_ID), eq(Set.of(CommentStatus.VISIBLE)), eq(CommentStatus.VISIBLE),
                any(), any(), any()))
                .thenReturn(List.of(hidden));

        CommentResponse response = commentService.getComments(null, MEDIA_ID, firstPage(10))
                .content().getFirst();

        assertThat(response.status()).isEqualTo(CommentStatus.HIDDEN);
        assertThat(response.content()).isNull();
        assertThat(response.author()).isNull();
        assertThat(response.canDelete()).isFalse();
    }

    @Test
    void getComments_manager_seesHiddenContentAndCanDelete() {
        stubManagerViewer();
        when(mediaService.getViewableMedia(MANAGER_ID, MEDIA_ID)).thenReturn(matchVideo);
        Comment hidden = comment(1L, bob, null, CommentStatus.HIDDEN);
        when(commentRepository.findNextRoots(
                eq(MEDIA_ID), eq(Set.of(CommentStatus.VISIBLE, CommentStatus.HIDDEN)),
                eq(CommentStatus.VISIBLE), any(), any(), any()))
                .thenReturn(List.of(hidden));

        CommentResponse response = commentService.getComments(MANAGER_ID, MEDIA_ID, firstPage(10))
                .content().getFirst();

        assertThat(response.content()).isEqualTo("nội dung 1");
        assertThat(response.author().id()).isEqualTo(3L);
        assertThat(response.canDelete()).isTrue();
    }

    @Test
    void getComments_manager_deletedRootStaysMasked() {
        stubManagerViewer();
        when(mediaService.getViewableMedia(MANAGER_ID, MEDIA_ID)).thenReturn(matchVideo);
        Comment deleted = comment(1L, bob, null, CommentStatus.DELETED);
        when(commentRepository.findNextRoots(any(), any(), any(), any(), any(), any()))
                .thenReturn(List.of(deleted));

        CommentResponse response = commentService.getComments(MANAGER_ID, MEDIA_ID, firstPage(10))
                .content().getFirst();

        assertThat(response.content()).isNull();
        assertThat(response.author()).isNull();
        assertThat(response.canDelete()).isFalse();
    }

    @Test
    void getComments_owner_canDeleteOwnVisibleComment() {
        when(accessPolicy.requireUser(MEMBER_ID)).thenReturn(member);
        when(accessPolicy.isClubManager(member)).thenReturn(false);
        when(mediaService.getViewableMedia(MEMBER_ID, MEDIA_ID)).thenReturn(matchVideo);
        when(commentRepository.findNextRoots(any(), any(), any(), any(), any(), any()))
                .thenReturn(List.of(
                        comment(2L, member, null, CommentStatus.VISIBLE),
                        comment(1L, bob, null, CommentStatus.VISIBLE)));

        List<CommentResponse> content =
                commentService.getComments(MEMBER_ID, MEDIA_ID, firstPage(10)).content();

        assertThat(content.get(0).canDelete()).isTrue();
        assertThat(content.get(1).canDelete()).isFalse();
    }

    // ==================== getReplies ====================

    @Test
    void getReplies_halfCursor_throwsInvalidCursor() {
        assertError(() -> commentService.getReplies(null, 100L,
                        new CommentCursorRequest(10, null, 5L)),
                BusinessErrorCode.INVALID_COMMENT_CURSOR);

        verifyNoInteractions(commentRepository);
    }

    @Test
    void getReplies_rootNotFound_throwsNotFound() {
        when(commentRepository.findById(100L)).thenReturn(Optional.empty());

        assertError(() -> commentService.getReplies(null, 100L, firstPage(10)),
                BusinessErrorCode.COMMENT_NOT_FOUND);
    }

    @Test
    void getReplies_targetIsItselfAReply_throwsNotFound() {
        Comment root = comment(100L, bob, null, CommentStatus.VISIBLE);
        Comment reply = comment(101L, bob, root, CommentStatus.VISIBLE);
        when(commentRepository.findById(101L)).thenReturn(Optional.of(reply));

        assertError(() -> commentService.getReplies(null, 101L, firstPage(10)),
                BusinessErrorCode.COMMENT_NOT_FOUND);
    }

    @Test
    void getReplies_returnsRepliesWithReplyToUser() {
        Comment root = comment(100L, bob, null, CommentStatus.VISIBLE);
        Comment reply = comment(101L, member, root, CommentStatus.VISIBLE);
        reply.setReplyToUser(bob);
        when(commentRepository.findById(100L)).thenReturn(Optional.of(root));
        when(mediaService.getViewableMedia(null, MEDIA_ID)).thenReturn(matchVideo);
        when(commentRepository.findNextReplies(
                eq(100L), eq(MEDIA_ID), eq(Set.of(CommentStatus.VISIBLE)),
                isNull(), isNull(), eq(PageRequest.of(0, 11))))
                .thenReturn(List.of(reply));

        CommentListResponse response = commentService.getReplies(null, 100L, firstPage(null));

        CommentResponse item = response.content().getFirst();
        assertThat(item.parentCommentId()).isEqualTo(100L);
        assertThat(item.replyTo().id()).isEqualTo(3L);
        assertThat(item.replyCount()).isZero();
        assertThat(response.hasNext()).isFalse();
    }

    @Test
    void getReplies_morePagesAvailable_returnsCursorOfLastItem() {
        Comment root = comment(100L, bob, null, CommentStatus.VISIBLE);
        Comment r1 = comment(101L, member, root, CommentStatus.VISIBLE);
        Comment r2 = comment(102L, member, root, CommentStatus.VISIBLE);
        when(commentRepository.findById(100L)).thenReturn(Optional.of(root));
        when(mediaService.getViewableMedia(null, MEDIA_ID)).thenReturn(matchVideo);
        when(commentRepository.findNextReplies(
                eq(100L), eq(MEDIA_ID), any(), eq(T0), eq(50L), eq(PageRequest.of(0, 2))))
                .thenReturn(List.of(r1, r2));

        CommentListResponse response =
                commentService.getReplies(null, 100L, new CommentCursorRequest(1, T0, 50L));

        assertThat(response.content()).hasSize(1);
        assertThat(response.hasNext()).isTrue();
        assertThat(response.nextCursor().id()).isEqualTo(101L);
    }

    // ==================== getComment ====================

    @Test
    void getComment_notFound_throwsNotFound() {
        when(commentRepository.findById(1L)).thenReturn(Optional.empty());

        assertError(() -> commentService.getComment(null, 1L), BusinessErrorCode.COMMENT_NOT_FOUND);
    }

    @Test
    void getComment_hiddenCommentIsMaskedForPublic() {
        when(commentRepository.findById(1L))
                .thenReturn(Optional.of(comment(1L, bob, null, CommentStatus.HIDDEN)));
        when(mediaService.getViewableMedia(null, MEDIA_ID)).thenReturn(matchVideo);

        CommentResponse response = commentService.getComment(null, 1L);

        assertThat(response.mediaId()).isEqualTo(MEDIA_ID);
        assertThat(response.content()).isNull();
    }

    @Test
    void getComment_visibleComment_returnsContent() {
        when(commentRepository.findById(1L))
                .thenReturn(Optional.of(comment(1L, bob, null, CommentStatus.VISIBLE)));
        when(mediaService.getViewableMedia(null, MEDIA_ID)).thenReturn(matchVideo);

        CommentResponse response = commentService.getComment(null, 1L);

        assertThat(response.content()).isEqualTo("nội dung 1");
    }

    // ==================== createComment ====================

    @Test
    void createComment_nonMember_throwsMembersOnly() {
        when(accessPolicy.requireUser(MEMBER_ID)).thenReturn(member);
        when(mediaService.getViewableMedia(MEMBER_ID, MEDIA_ID)).thenReturn(matchVideo);
        when(accessPolicy.isClubManager(member)).thenReturn(false);
        when(membershipRepository.existsByUser_IdAndStatus(MEMBER_ID, MembershipStatus.ACTIVE))
                .thenReturn(false);

        assertError(() -> commentService.createComment(MEMBER_ID, MEDIA_ID,
                        new CreateCommentRequest("hi", null)),
                BusinessErrorCode.COMMENT_MEMBERS_ONLY);

        verify(commentRepository, never()).saveAndFlush(any());
    }

    @Test
    void createComment_photo_throwsNotSupported() {
        matchVideo.setMediaType(MediaKind.IMAGE);
        when(accessPolicy.requireUser(MEMBER_ID)).thenReturn(member);
        when(mediaService.getViewableMedia(MEMBER_ID, MEDIA_ID)).thenReturn(matchVideo);

        assertError(() -> commentService.createComment(MEMBER_ID, MEDIA_ID,
                        new CreateCommentRequest("hi", null)),
                BusinessErrorCode.COMMENT_MEDIA_NOT_SUPPORTED);
    }

    @Test
    void createComment_videoNotAttachedToMatch_throwsNotSupported() {
        matchVideo.setMatch(null);
        when(accessPolicy.requireUser(MEMBER_ID)).thenReturn(member);
        when(mediaService.getViewableMedia(MEMBER_ID, MEDIA_ID)).thenReturn(matchVideo);

        assertError(() -> commentService.createComment(MEMBER_ID, MEDIA_ID,
                        new CreateCommentRequest("hi", null)),
                BusinessErrorCode.COMMENT_MEDIA_NOT_SUPPORTED);
    }

    @Test
    void createComment_mediaHiddenByModeration_throwsMediaNotFound() {
        matchVideo.setModerationStatus(ModerationStatus.HIDDEN);
        stubActiveMemberOnMatchVideo();

        assertError(() -> commentService.createComment(MEMBER_ID, MEDIA_ID,
                        new CreateCommentRequest("hi", null)),
                BusinessErrorCode.MEDIA_NOT_FOUND);
    }

    @Test
    void createComment_mediaStillUploading_throwsMediaNotFound() {
        matchVideo.setUploadStatus(UploadStatus.PENDING);
        stubActiveMemberOnMatchVideo();

        assertError(() -> commentService.createComment(MEMBER_ID, MEDIA_ID,
                        new CreateCommentRequest("hi", null)),
                BusinessErrorCode.MEDIA_NOT_FOUND);
    }

    @Test
    void createComment_manager_canCommentWithoutMembership() {
        stubManagerViewer();
        when(mediaService.getViewableMedia(MANAGER_ID, MEDIA_ID)).thenReturn(matchVideo);

        CommentResponse response = commentService.createComment(MANAGER_ID, MEDIA_ID,
                new CreateCommentRequest("Chào cả nhà", null));

        assertThat(response.content()).isEqualTo("Chào cả nhà");
        verifyNoInteractions(membershipRepository);
    }

    @Test
    void createComment_root_isSavedTrimmedWithoutNotification() {
        stubActiveMemberOnMatchVideo();
        when(avatarUrlResolver.resolve(member)).thenReturn("https://cdn/an.png");

        CommentResponse response = commentService.createComment(MEMBER_ID, MEDIA_ID,
                new CreateCommentRequest("  Trận hay quá  ", null));

        Comment saved = captureSavedComment();
        assertThat(saved.getContent()).isEqualTo("Trận hay quá");
        assertThat(saved.getStatus()).isEqualTo(CommentStatus.VISIBLE);
        assertThat(saved.getAuthor()).isSameAs(member);
        assertThat(saved.getMedia()).isSameAs(matchVideo);
        assertThat(saved.getParentComment()).isNull();
        assertThat(saved.getReplyToUser()).isNull();

        verify(entityManager).refresh(saved);
        verifyNoInteractions(notificationService);

        assertThat(response.parentCommentId()).isNull();
        assertThat(response.author().avatarUrl()).isEqualTo("https://cdn/an.png");
        assertThat(response.canDelete()).isTrue();
        assertThat(response.replyCount()).isZero();
    }

    @Test
    void createComment_replyToRoot_attachesToRootAndNotifiesRootAuthor() {
        stubActiveMemberOnMatchVideo();
        Comment root = comment(100L, bob, null, CommentStatus.VISIBLE);
        when(commentRepository.findByIdAndMedia(100L, MEDIA_ID)).thenReturn(Optional.of(root));

        CommentResponse response = commentService.createComment(MEMBER_ID, MEDIA_ID,
                new CreateCommentRequest("Đồng ý", 100L));

        Comment saved = captureSavedComment();
        assertThat(saved.getParentComment()).isSameAs(root);
        assertThat(saved.getReplyToUser()).isNull();
        assertThat(response.parentCommentId()).isEqualTo(100L);
        assertThat(response.replyTo()).isNull();

        verify(notificationService).createNotification(
                eq(bob), eq(member), eq(NotificationType.COMMENT_REPLIED),
                any(String.class), any(String.class),
                eq(NotificationResourceType.COMMENT), any());
    }

    @Test
    void createComment_replyToReply_attachesToRootRecordsReplyToAndNotifiesOnlyThatUser() {
        stubActiveMemberOnMatchVideo();
        User carol = user(4L, "Chi");
        Comment root = comment(100L, bob, null, CommentStatus.VISIBLE);
        Comment reply = comment(101L, carol, root, CommentStatus.VISIBLE);
        when(commentRepository.findByIdAndMedia(101L, MEDIA_ID)).thenReturn(Optional.of(reply));

        CommentResponse response = commentService.createComment(MEMBER_ID, MEDIA_ID,
                new CreateCommentRequest("ok", 101L));

        Comment saved = captureSavedComment();
        assertThat(saved.getParentComment()).isSameAs(root);
        assertThat(saved.getReplyToUser()).isSameAs(carol);
        assertThat(response.parentCommentId()).isEqualTo(100L);
        assertThat(response.replyTo().id()).isEqualTo(4L);

        verify(notificationService).createNotification(
                eq(carol), eq(member), eq(NotificationType.COMMENT_REPLIED),
                any(String.class), any(String.class),
                eq(NotificationResourceType.COMMENT), any());
        verifyNoMoreInteractions(notificationService);
    }

    @Test
    void createComment_replyToOwnComment_doesNotNotify() {
        stubActiveMemberOnMatchVideo();
        Comment own = comment(100L, member, null, CommentStatus.VISIBLE);
        when(commentRepository.findByIdAndMedia(100L, MEDIA_ID)).thenReturn(Optional.of(own));

        commentService.createComment(MEMBER_ID, MEDIA_ID, new CreateCommentRequest("bổ sung", 100L));

        verifyNoInteractions(notificationService);
    }

    @Test
    void createComment_notification_containsActorNameAndTruncatedPreview() {
        stubActiveMemberOnMatchVideo();
        Comment root = comment(100L, bob, null, CommentStatus.VISIBLE);
        when(commentRepository.findByIdAndMedia(100L, MEDIA_ID)).thenReturn(Optional.of(root));
        String longContent = "x".repeat(150);

        commentService.createComment(MEMBER_ID, MEDIA_ID, new CreateCommentRequest(longContent, 100L));

        ArgumentCaptor<String> content = ArgumentCaptor.forClass(String.class);
        verify(notificationService).createNotification(
                any(), any(), any(), any(String.class), content.capture(), any(), any());
        assertThat(content.getValue())
                .contains("An")
                .contains("x".repeat(100) + "…")
                .doesNotContain("x".repeat(101));
    }

    @Test
    void createComment_parentNotInThisMedia_throwsNotFound() {
        stubActiveMemberOnMatchVideo();
        when(commentRepository.findByIdAndMedia(100L, MEDIA_ID)).thenReturn(Optional.empty());

        assertError(() -> commentService.createComment(MEMBER_ID, MEDIA_ID,
                        new CreateCommentRequest("hi", 100L)),
                BusinessErrorCode.COMMENT_NOT_FOUND);

        verify(commentRepository, never()).saveAndFlush(any());
    }

    @Test
    void createComment_replyToHiddenOrDeletedComment_throwsNotFound() {
        stubActiveMemberOnMatchVideo();
        Comment hidden = comment(100L, bob, null, CommentStatus.HIDDEN);
        when(commentRepository.findByIdAndMedia(100L, MEDIA_ID)).thenReturn(Optional.of(hidden));

        assertError(() -> commentService.createComment(MEMBER_ID, MEDIA_ID,
                        new CreateCommentRequest("hi", 100L)),
                BusinessErrorCode.COMMENT_NOT_FOUND);

        verifyNoInteractions(notificationService);
    }

    // ==================== deleteComment ====================

    @Test
    void deleteComment_notFound_throwsNotFound() {
        stubDeleteActor(member, false);
        when(commentRepository.findByIdForUpdate(100L)).thenReturn(Optional.empty());

        assertError(() -> commentService.deleteComment(MEMBER_ID, 100L),
                BusinessErrorCode.COMMENT_NOT_FOUND);
    }

    @Test
    void deleteComment_ownerDeletesOwnVisible_setsDeletedAtWithoutAudit() {
        stubDeleteActor(member, false);
        Comment own = comment(100L, member, null, CommentStatus.VISIBLE);
        stubLockedComment(own);

        commentService.deleteComment(MEMBER_ID, 100L);

        assertThat(own.getStatus()).isEqualTo(CommentStatus.DELETED);
        assertThat(own.getDeletedAt()).isNotNull();
        verifyNoInteractions(auditRecordService);
    }

    @Test
    void deleteComment_otherUsersComment_throwsForbidden() {
        stubDeleteActor(member, false);
        Comment others = comment(100L, bob, null, CommentStatus.VISIBLE);
        stubLockedComment(others);

        assertError(() -> commentService.deleteComment(MEMBER_ID, 100L), BusinessErrorCode.FORBIDDEN);

        assertThat(others.getStatus()).isEqualTo(CommentStatus.VISIBLE);
        assertThat(others.getDeletedAt()).isNull();
    }

    @Test
    void deleteComment_ownerCannotDeleteOwnHiddenComment() {
        stubDeleteActor(member, false);
        stubLockedComment(comment(100L, member, null, CommentStatus.HIDDEN));

        assertError(() -> commentService.deleteComment(MEMBER_ID, 100L),
                BusinessErrorCode.COMMENT_NOT_FOUND);
    }

    @Test
    void deleteComment_alreadyDeleted_throwsNotFoundEvenForManager() {
        stubDeleteActor(manager, true);
        stubLockedComment(comment(100L, bob, null, CommentStatus.DELETED));

        assertError(() -> commentService.deleteComment(MANAGER_ID, 100L),
                BusinessErrorCode.COMMENT_NOT_FOUND);
    }

    @Test
    void deleteComment_managerDeletesOthersHiddenComment_isAudited() {
        stubDeleteActor(manager, true);
        Comment others = comment(100L, bob, null, CommentStatus.HIDDEN);
        stubLockedComment(others);

        commentService.deleteComment(MANAGER_ID, 100L);

        assertThat(others.getStatus()).isEqualTo(CommentStatus.DELETED);
        assertThat(others.getDeletedAt()).isNotNull();

        @SuppressWarnings("unchecked")
        ArgumentCaptor<Map<String, Object>> changes = ArgumentCaptor.forClass(Map.class);
        verify(auditRecordService).record(
                eq(manager), eq(AuditAction.COMMENT_DELETED), eq(AuditTargetType.COMMENT),
                eq(100L), any(AuditTargetSnapshot.class), isNull(), changes.capture());
        assertThat(changes.getValue()).containsKey("status");
    }

    @Test
    void deleteComment_managerDeletesOwnComment_isNotAudited() {
        stubDeleteActor(manager, true);
        stubLockedComment(comment(100L, manager, null, CommentStatus.VISIBLE));

        commentService.deleteComment(MANAGER_ID, 100L);

        verifyNoInteractions(auditRecordService);
    }

    // ==================== hideComment ====================

    @Test
    void hideComment_notManager_throwsForbidden() {
        when(accessPolicy.requireManager(MEMBER_ID))
                .thenThrow(new BusinessException(BusinessErrorCode.FORBIDDEN));

        assertError(() -> commentService.hideComment(MEMBER_ID, 100L, null),
                BusinessErrorCode.FORBIDDEN);

        verifyNoInteractions(commentRepository, auditRecordService);
    }

    @Test
    void hideComment_notFound_throwsNotFound() {
        when(accessPolicy.requireManager(MANAGER_ID)).thenReturn(manager);
        when(commentRepository.findByIdForUpdate(100L)).thenReturn(Optional.empty());

        assertError(() -> commentService.hideComment(MANAGER_ID, 100L, null),
                BusinessErrorCode.COMMENT_NOT_FOUND);
    }

    @Test
    void hideComment_alreadyHidden_throwsNotHideable() {
        when(accessPolicy.requireManager(MANAGER_ID)).thenReturn(manager);
        stubLockedComment(comment(100L, bob, null, CommentStatus.HIDDEN));

        assertError(() -> commentService.hideComment(MANAGER_ID, 100L,
                        new CommentModerationRequest("spam")),
                BusinessErrorCode.COMMENT_NOT_HIDEABLE);

        verifyNoInteractions(auditRecordService);
    }

    @Test
    void hideComment_visible_becomesHiddenAndAuditsTrimmedReason() {
        when(accessPolicy.requireManager(MANAGER_ID)).thenReturn(manager);
        Comment visible = comment(100L, bob, null, CommentStatus.VISIBLE);
        stubLockedComment(visible);

        commentService.hideComment(MANAGER_ID, 100L, new CommentModerationRequest("  spam  "));

        assertThat(visible.getStatus()).isEqualTo(CommentStatus.HIDDEN);
        ArgumentCaptor<String> reason = ArgumentCaptor.forClass(String.class);
        verify(auditRecordService).record(
                eq(manager), eq(AuditAction.COMMENT_HIDDEN), eq(AuditTargetType.COMMENT),
                eq(100L), any(AuditTargetSnapshot.class), reason.capture(), any());
        assertThat(reason.getValue()).isEqualTo("spam");
    }

    @Test
    void hideComment_blankReason_isRecordedAsNull() {
        when(accessPolicy.requireManager(MANAGER_ID)).thenReturn(manager);
        stubLockedComment(comment(100L, bob, null, CommentStatus.VISIBLE));

        commentService.hideComment(MANAGER_ID, 100L, new CommentModerationRequest("   "));

        verify(auditRecordService).record(
                eq(manager), eq(AuditAction.COMMENT_HIDDEN), eq(AuditTargetType.COMMENT),
                eq(100L), any(AuditTargetSnapshot.class), isNull(), any());
    }

    // ==================== restoreComment ====================

    @Test
    void restoreComment_deleted_throwsNotRestorable() {
        when(accessPolicy.requireManager(MANAGER_ID)).thenReturn(manager);
        stubLockedComment(comment(100L, bob, null, CommentStatus.DELETED));

        assertError(() -> commentService.restoreComment(MANAGER_ID, 100L, null),
                BusinessErrorCode.COMMENT_NOT_RESTORABLE);

        verifyNoInteractions(auditRecordService);
    }

    @Test
    void restoreComment_visible_throwsNotRestorable() {
        when(accessPolicy.requireManager(MANAGER_ID)).thenReturn(manager);
        stubLockedComment(comment(100L, bob, null, CommentStatus.VISIBLE));

        assertError(() -> commentService.restoreComment(MANAGER_ID, 100L, null),
                BusinessErrorCode.COMMENT_NOT_RESTORABLE);
    }

    @Test
    void restoreComment_hidden_becomesVisibleAndAudits() {
        when(accessPolicy.requireManager(MANAGER_ID)).thenReturn(manager);
        Comment hidden = comment(100L, bob, null, CommentStatus.HIDDEN);
        stubLockedComment(hidden);

        commentService.restoreComment(MANAGER_ID, 100L, null);

        assertThat(hidden.getStatus()).isEqualTo(CommentStatus.VISIBLE);
        verify(auditRecordService).record(
                eq(manager), eq(AuditAction.COMMENT_RESTORED), eq(AuditTargetType.COMMENT),
                eq(100L), any(AuditTargetSnapshot.class), isNull(), any());
    }
}
