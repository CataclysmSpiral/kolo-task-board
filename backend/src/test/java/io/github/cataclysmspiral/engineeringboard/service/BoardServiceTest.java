package io.github.cataclysmspiral.engineeringboard.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.time.Instant;
import java.util.Optional;

import io.github.cataclysmspiral.engineeringboard.model.Board;
import io.github.cataclysmspiral.engineeringboard.repository.BoardRepository;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.test.util.ReflectionTestUtils;

/**
 * BoardServiceTest verifies business logic inside BoardService.
 *
 * Unlike controller tests, this test does not test HTTP endpoints.
 * It tests whether the service correctly saves boards and records activity events.
 */
@ExtendWith(MockitoExtension.class)
class BoardServiceTest {

    @Mock
    private BoardRepository boardRepository;

    @Mock
    private ActivityEventService activityEventService;

    @InjectMocks
    private BoardService boardService;

    /**
     * Verifies that createBoard saves a board and records a BOARD_CREATED activity event.
     */
    @Test
    void createBoardShouldSaveBoardAndRecordActivityEvent() {
        Board savedBoard = new Board(
                "Engineering Workflow Board",
                "A board for managing software engineering tasks"
        );

        ReflectionTestUtils.setField(savedBoard, "id", 1L);
        ReflectionTestUtils.setField(savedBoard, "createdAt", Instant.parse("2026-07-02T10:00:00Z"));
        ReflectionTestUtils.setField(savedBoard, "updatedAt", Instant.parse("2026-07-02T10:00:00Z"));

        when(boardRepository.save(org.mockito.ArgumentMatchers.any(Board.class)))
                .thenReturn(savedBoard);

        Board result = boardService.createBoard(
                "Engineering Workflow Board",
                "A board for managing software engineering tasks"
        );

        assertThat(result.getId()).isEqualTo(1L);
        assertThat(result.getName()).isEqualTo("Engineering Workflow Board");
        assertThat(result.getDescription()).isEqualTo("A board for managing software engineering tasks");

        verify(activityEventService).recordEvent(
                "BOARD_CREATED",
                "Board \"Engineering Workflow Board\" was created.",
                1L,
                null,
                null
        );
    }

    /**
     * Verifies that getBoardById returns the board when it exists.
     */
    @Test
    void getBoardByIdShouldReturnBoardWhenBoardExists() {
        Board board = new Board(
                "Engineering Workflow Board",
                "A board for managing software engineering tasks"
        );

        ReflectionTestUtils.setField(board, "id", 1L);

        when(boardRepository.findById(1L)).thenReturn(Optional.of(board));

        Optional<Board> result = boardService.getBoardById(1L);

        assertThat(result).isPresent();
        assertThat(result.get().getId()).isEqualTo(1L);
        assertThat(result.get().getName()).isEqualTo("Engineering Workflow Board");
    }

    /**
     * Verifies that getBoardById returns Optional.empty when the board does not exist.
     */
    @Test
    void getBoardByIdShouldReturnEmptyWhenBoardDoesNotExist() {
        when(boardRepository.findById(999L)).thenReturn(Optional.empty());

        Optional<Board> result = boardService.getBoardById(999L);

        assertThat(result).isEmpty();
    }
}