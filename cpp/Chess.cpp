
#include <iostream>
#include <fstream>
#include <windows.h>
#include <cstdlib>
using namespace std;

// GLOBAL HISTORY(UNDO / REDO + SAVE / LOAD)

char historyBoard[200][8][8];
char historyPlayer[200];

bool historyWhiteKingMoved[200];
bool historyBlackKingMoved[200];
bool historyWhiteRookLeftMoved[200];
bool historyWhiteRookRightMoved[200];
bool historyBlackRookLeftMoved[200];
bool historyBlackRookRightMoved[200];

int historyIndex = 0;
int maxHistory = 0;

// CASTLING FLAGS

bool whiteKingMoved = false;
bool blackKingMoved = false;
bool whiteRookLeftMoved = false;
bool whiteRookRightMoved = false;
bool blackRookLeftMoved = false;
bool blackRookRightMoved = false;

// CONSOLE COLOR

void color(int k)
{
    HANDLE hConsole = GetStdHandle(STD_OUTPUT_HANDLE);
    SetConsoleTextAttribute(hConsole, k);
}

// BASIC HELPERS

bool inBounds(int r, int c)
{
    if (r >= 0 && r < 8 && c >= 0 && c < 8)
    {
        return true;
    }
        
    return false;
}

bool isWhite(char board[8][8], int r, int c)
{
    if (board[r][c] >= 'a' && board[r][c] <= 'z')
    {
        return true;
    }
        
    return false;
}

bool isBlack(char board[8][8], int r, int c)
{
    if (board[r][c] >= 'A' && board[r][c] <= 'Z')
        return true;
    return false;
}

bool isEmpty(char board[8][8], int r, int c)
{
    if (board[r][c] == '.') {
        return true;
    }
     
    return false;
}

// BOARD INITIALIZATION

void initializeBoard(char board[8][8])
{
    // Black pieces 
    const char backRow[8] = { 'R','N','B','Q','K','B','N','R' };
    for (int j = 0; j < 8; j++) {
        board[0][j] = backRow[j];
        board[1][j] = 'P';
    }

    // Empty squares 
    for (int i = 2; i < 6; i++)
        for (int j = 0; j < 8; j++)
            board[i][j] = '.';

    // White pieces 
    for (int j = 0; j < 8; j++) {
        board[6][j] = 'p';
        board[7][j] = backRow[j] + 32; 
    }
}

// DISPLAY BOARD

void displayBoard(char board[8][8])
{
    color(11);
    cout << "     1    2    3    4    5    6    7    8" << endl << endl;

    for (int i = 0; i < 8; i++)
    {
        color(11);
        cout << " " << i + 1 << "   ";

        for (int j = 0; j < 8; j++)
        {
            if (isWhite(board, i, j))
                color(15);
            else if (isBlack(board, i, j))
                color(8);
            else
                color(7);

            cout << board[i][j] << "    ";
        }
        cout << endl << endl;
    }
    color(7);
}

// INPUT HELPERS

bool validInput(int r, int c)
{
    if (r < 1 || r > 8 || c < 1 || c > 8)
        return false;
    return true;
}

void takeSource(int& r, int& c)
{
    cout << "Enter source row (1-8): ";
    cin >> r;
    cout << "Enter source column (1-8): ";
    cin >> c;
}

void takeDestination(int& r, int& c)
{
    cout << "Enter destination row (1-8): ";
    cin >> r;
    cout << "Enter destination column (1-8): ";
    cin >> c;
}

// PATH CHECK

bool pathClear(char board[8][8], int sr, int sc, int dr, int dc)
{
    int rStep = 0;
    int cStep = 0;

    if (dr > sr) rStep = 1;
    if (dr < sr) rStep = -1;
    if (dc > sc) cStep = 1;
    if (dc < sc) cStep = -1;

    sr += rStep;
    sc += cStep;

    while (sr != dr || sc != dc)
    {
        if (board[sr][sc] != '.')
            return false;

        sr += rStep;
        sc += cStep;
    }
    return true;
}

// PIECE MOVES

bool validPawnMove(char board[8][8], int sr, int sc, int dr, int dc)
{
    char p = board[sr][sc];

    if (p == 'p')
    {
        if (sc == dc && dr == sr - 1 && isEmpty(board, dr, dc))
            return true;

        if (sr == 6 && sc == dc && dr == sr - 2)
            if (isEmpty(board, sr - 1, sc) && isEmpty(board, dr, dc))
                return true;

        if (dr == sr - 1 && (dc == sc + 1 || dc == sc - 1))
            if (isBlack(board, dr, dc))
                return true;
    }

    if (p == 'P')
    {
        if (sc == dc && dr == sr + 1 && isEmpty(board, dr, dc))
            return true;

        if (sr == 1 && sc == dc && dr == sr + 2)
            if (isEmpty(board, sr + 1, sc) && isEmpty(board, dr, dc))
                return true;

        if (dr == sr + 1 && (dc == sc + 1 || dc == sc - 1))
            if (isWhite(board, dr, dc))
                return true;
    }
    return false;
}

bool validKnightMove(int sr, int sc, int dr, int dc)
{
    int r = abs(dr - sr);
    int c = abs(dc - sc);

    if ((r == 2 && c == 1) || (r == 1 && c == 2))
        return true;
    return false;
}

bool validRookMove(char board[8][8], int sr, int sc, int dr, int dc)
{
    if (sr != dr && sc != dc)
        return false;

    return pathClear(board, sr, sc, dr, dc);
}

bool validBishopMove(char board[8][8], int sr, int sc, int dr, int dc)
{
    if (abs(dr - sr) != abs(dc - sc))
        return false;

    return pathClear(board, sr, sc, dr, dc);
}

bool validQueenMove(char board[8][8], int sr, int sc, int dr, int dc)
{
    if (validRookMove(board, sr, sc, dr, dc))
        return true;

    if (validBishopMove(board, sr, sc, dr, dc))
        return true;

    return false;
}

bool validKingMove(int sr, int sc, int dr, int dc)
{
    if (abs(dr - sr) <= 1 && abs(dc - sc) <= 1)
        return true;
    return false;
}

// FIND KING

void findKing(char board[8][8], char player, int& kr, int& kc)
{
    char king;
    if (player == 'W')
        king = 'k';
    else
        king = 'K';

    for (int i = 0; i < 8; i++)
        for (int j = 0; j < 8; j++)
            if (board[i][j] == king)
            {
                kr = i;
                kc = j;
            }
}

// CHECK LOGIC

bool isCheck(char board[8][8], char player);
bool isValidMove(char board[8][8], int sr, int sc, int dr, int dc, char player);

bool leavesKingInCheck(char board[8][8], int sr, int sc, int dr, int dc, char player)
{
    char temp = board[dr][dc];
    char piece = board[sr][sc];

    board[dr][dc] = piece;
    board[sr][sc] = '.';

    bool check = isCheck(board, player);

    board[sr][sc] = piece;
    board[dr][dc] = temp;

    return check;
}

// Castling validation
bool validCastlingMove(char board[8][8], int sr, int sc, int dr, int dc, char player)
{
    // Must be king moving 2 squares horizontally
    if (abs(dc - sc) != 2 || sr != dr)
        return false;

    char king = (player == 'W') ? 'k' : 'K';
    if (board[sr][sc] != king)
        return false;

    // Check if king or rook has moved
    if (player == 'W')
    {
        if (whiteKingMoved)
            return false;

        // Kingside castling
        if (dc == 6)
        {
            if (whiteRookRightMoved)
                return false;
            if (board[7][5] != '.' || board[7][6] != '.')
                return false;
            if (!pathClear(board, 7, 4, 7, 7))
                return false;
            // King can't be in check or pass through check
            if (isCheck(board, player))
                return false;
            if (leavesKingInCheck(board, 7, 4, 7, 5, player))
                return false;
            if (leavesKingInCheck(board, 7, 4, 7, 6, player))
                return false;
            return true;
        }
        // Queenside castling
        else if (dc == 2)
        {
            if (whiteRookLeftMoved)
                return false;
            if (board[7][1] != '.' || board[7][2] != '.' || board[7][3] != '.')
                return false;
            if (!pathClear(board, 7, 4, 7, 0))
                return false;
            if (isCheck(board, player))
                return false;
            if (leavesKingInCheck(board, 7, 4, 7, 3, player))
                return false;
            if (leavesKingInCheck(board, 7, 4, 7, 2, player))
                return false;
            return true;
        }
    }
    else // Black
    {
        if (blackKingMoved)
            return false;

        if (dc == 6)
        {
            if (blackRookRightMoved)
                return false;
            if (board[0][5] != '.' || board[0][6] != '.')
                return false;
            if (!pathClear(board, 0, 4, 0, 7))
                return false;
            if (isCheck(board, player))
                return false;
            if (leavesKingInCheck(board, 0, 4, 0, 5, player))
                return false;
            if (leavesKingInCheck(board, 0, 4, 0, 6, player))
                return false;
            return true;
        }
        else if (dc == 2)
        {
            if (blackRookLeftMoved)
                return false;
            if (board[0][1] != '.' || board[0][2] != '.' || board[0][3] != '.')
                return false;
            if (!pathClear(board, 0, 4, 0, 0))
                return false;
            if (isCheck(board, player))
                return false;
            if (leavesKingInCheck(board, 0, 4, 0, 3, player))
                return false;
            if (leavesKingInCheck(board, 0, 4, 0, 2, player))
                return false;
            return true;
        }
    }
    return false;
}

bool isValidMove(char board[8][8], int sr, int sc, int dr, int dc, char player)
{
    if (!inBounds(dr, dc))
        return false;

    if (player == 'W' && isWhite(board, dr, dc))
        return false;

    if (player == 'B' && isBlack(board, dr, dc))
        return false;

    char piece = board[sr][sc];
    bool valid = false;

    if (piece == 'p' || piece == 'P')
        valid = validPawnMove(board, sr, sc, dr, dc);
    else if (piece == 'n' || piece == 'N')
        valid = validKnightMove(sr, sc, dr, dc);
    else if (piece == 'r' || piece == 'R')
        valid = validRookMove(board, sr, sc, dr, dc);
    else if (piece == 'b' || piece == 'B')
        valid = validBishopMove(board, sr, sc, dr, dc);
    else if (piece == 'q' || piece == 'Q')
        valid = validQueenMove(board, sr, sc, dr, dc);
    else if (piece == 'k' || piece == 'K')
    {
        valid = validKingMove(sr, sc, dr, dc);
        // Check for castling
        if (!valid && abs(dc - sc) == 2)
            valid = validCastlingMove(board, sr, sc, dr, dc, player);
    }

    if (!valid)
        return false;

    
    if ((piece == 'k' || piece == 'K') && abs(dc - sc) == 2)
        return true;

    if (leavesKingInCheck(board, sr, sc, dr, dc, player))
        return false;

    return true;
}

bool isCheck(char board[8][8], char player)
{
    int kr, kc;
    findKing(board, player, kr, kc);

    char opponent;
    if (player == 'W')
        opponent = 'B';
    else
        opponent = 'W';

    for (int i = 0; i < 8; i++)
        for (int j = 0; j < 8; j++)
            if (board[i][j] != '.')
            {
                bool isOpponent;
                if (opponent == 'W')
                    isOpponent = isWhite(board, i, j);
                else
                    isOpponent = isBlack(board, i, j);

                if (isOpponent)
                {
                    char piece = board[i][j];
                    bool canAttack = false;

                    if (piece == 'p' || piece == 'P')
                        canAttack = validPawnMove(board, i, j, kr, kc);
                    else if (piece == 'n' || piece == 'N')
                        canAttack = validKnightMove(i, j, kr, kc);
                    else if (piece == 'r' || piece == 'R')
                        canAttack = validRookMove(board, i, j, kr, kc);
                    else if (piece == 'b' || piece == 'B')
                        canAttack = validBishopMove(board, i, j, kr, kc);
                    else if (piece == 'q' || piece == 'Q')
                        canAttack = validQueenMove(board, i, j, kr, kc);
                    else if (piece == 'k' || piece == 'K')
                        canAttack = validKingMove(i, j, kr, kc);

                    if (canAttack)
                        return true;
                }
            }

    return false;
}

// CHECKMATE / STALEMATE

bool hasLegalMoves(char board[8][8], char player)
{
    for (int sr = 0; sr < 8; sr++)
        for (int sc = 0; sc < 8; sc++)
        {
            bool isPlayerPiece;
            if (player == 'W')
                isPlayerPiece = isWhite(board, sr, sc);
            else
                isPlayerPiece = isBlack(board, sr, sc);

            if (isPlayerPiece)
            {
                for (int dr = 0; dr < 8; dr++)
                    for (int dc = 0; dc < 8; dc++)
                    {
                        if (isValidMove(board, sr, sc, dr, dc, player))
                            return true;
                    }
            }
        }
    return false;
}

// DISPLAY ALL VALID MOVES (HINT SYSTEM)

void displayAllMoves(char board[8][8], int sr, int sc, char player)
{
    system("cls");
    color(14);
    cout << "=== HINT MODE: Valid Moves ===\n\n";
    color(11);
    cout << "     1    2    3    4    5    6    7    8\n\n";

    for (int i = 0; i < 8; i++)
    {
        color(11);
        cout << " " << i + 1 << "   ";

        for (int j = 0; j < 8; j++)
        {
            bool validDest = isValidMove(board, sr, sc, i, j, player);

            if (validDest && board[i][j] == '.')
                color(10); // Green for empty valid move
            else if (validDest && board[i][j] != '.')
                color(12); // Red for capture
            else if (isWhite(board, i, j))
                color(15);
            else if (isBlack(board, i, j))
                color(8);
            else
                color(7);

            cout << board[i][j] << "    ";
        }
        cout << endl << endl;
    }

    color(10);
    cout << "\nGREEN = Valid Move | ";
    color(12);
    cout << "RED = Capture\n";
    color(7);
    cout << "\nPress any key to continue...";
    cin.ignore();
    cin.get();
}

// PAWN PROMOTION

void handlePawnPromotion(char board[8][8], int dr, int dc)
{
    char p = board[dr][dc];

    if ((p == 'p' && dr == 0) || (p == 'P' && dr == 7))
    {
        char ch;
        cout << "Promote pawn to (Q/R/B/N): ";
        cin >> ch;

        if (p == 'p')
            ch = tolower(ch);
        else
            ch = toupper(ch);

        if (ch != 'q' && ch != 'r' && ch != 'b' && ch != 'n' &&
            ch != 'Q' && ch != 'R' && ch != 'B' && ch != 'N')
        {
            ch = (p == 'p') ? 'q' : 'Q';
        }

        board[dr][dc] = ch;
    }
}


// HISTORY MANAGEMENT

void saveToHistory(char board[8][8], char player)
{
    for (int i = 0; i < 8; i++)
        for (int j = 0; j < 8; j++)
            historyBoard[historyIndex][i][j] = board[i][j];

    historyPlayer[historyIndex] = player;
    historyWhiteKingMoved[historyIndex] = whiteKingMoved;
    historyBlackKingMoved[historyIndex] = blackKingMoved;
    historyWhiteRookLeftMoved[historyIndex] = whiteRookLeftMoved;
    historyWhiteRookRightMoved[historyIndex] = whiteRookRightMoved;
    historyBlackRookLeftMoved[historyIndex] = blackRookLeftMoved;
    historyBlackRookRightMoved[historyIndex] = blackRookRightMoved;

    historyIndex++;
    maxHistory = historyIndex;
}

void loadFromHistory(char board[8][8], char& player, int index)
{
    for (int i = 0; i < 8; i++)
        for (int j = 0; j < 8; j++)
            board[i][j] = historyBoard[index][i][j];

    player = historyPlayer[index];
    whiteKingMoved = historyWhiteKingMoved[index];
    blackKingMoved = historyBlackKingMoved[index];
    whiteRookLeftMoved = historyWhiteRookLeftMoved[index];
    whiteRookRightMoved = historyWhiteRookRightMoved[index];
    blackRookLeftMoved = historyBlackRookLeftMoved[index];
    blackRookRightMoved = historyBlackRookRightMoved[index];
}

// SAVE & LOAD GAME TO FILE

void saveGame()
{
    ofstream out("chess_save.txt");

    out << historyIndex << " " << maxHistory << endl;

    for (int h = 0; h < historyIndex; h++)
    {
        out << historyPlayer[h] << endl;

        out << historyWhiteKingMoved[h] << " "
            << historyBlackKingMoved[h] << " "
            << historyWhiteRookLeftMoved[h] << " "
            << historyWhiteRookRightMoved[h] << " "
            << historyBlackRookLeftMoved[h] << " "
            << historyBlackRookRightMoved[h] << endl;

        for (int i = 0; i < 8; i++)
        {
            for (int j = 0; j < 8; j++)
                out << historyBoard[h][i][j];
            out << endl;
        }
    }
    out.close();

    color(10);
    cout << "\nGame saved successfully!\n";
    color(7);
    Sleep(1000);
}

bool loadGame(char board[8][8], char& player)
{
    ifstream in("chess_save.txt");
    if (!in)
    {
        color(12);
        cout << "No saved game found!\n";
        color(7);
        Sleep(1500);
        return false;
    }

    in >> historyIndex >> maxHistory;

    for (int h = 0; h < historyIndex; h++)
    {
        in >> historyPlayer[h];

        in >> historyWhiteKingMoved[h]
            >> historyBlackKingMoved[h]
            >> historyWhiteRookLeftMoved[h]
            >> historyWhiteRookRightMoved[h]
            >> historyBlackRookLeftMoved[h]
            >> historyBlackRookRightMoved[h];

        for (int i = 0; i < 8; i++)
            for (int j = 0; j < 8; j++)
                in >> historyBoard[h][i][j];
    }
    in.close();

    // Load the last state
    historyIndex--;
    loadFromHistory(board, player, historyIndex);
    historyIndex++;

    color(10);
    cout << "Game loaded successfully!\n";
    color(7);
    Sleep(1000);
    return true;
}

// AI OPPONENT

bool isUnderAttack(char board[8][8], int r, int c, char byPlayer)
{
    for (int i = 0; i < 8; i++)
        for (int j = 0; j < 8; j++)
        {
            bool isAttacker;
            if (byPlayer == 'W')
                isAttacker = isWhite(board, i, j);
            else
                isAttacker = isBlack(board, i, j);

            if (isAttacker)
            {
                char piece = board[i][j];
                bool canAttack = false;

                if (piece == 'p' || piece == 'P')
                    canAttack = validPawnMove(board, i, j, r, c);
                else if (piece == 'n' || piece == 'N')
                    canAttack = validKnightMove(i, j, r, c);
                else if (piece == 'r' || piece == 'R')
                    canAttack = validRookMove(board, i, j, r, c);
                else if (piece == 'b' || piece == 'B')
                    canAttack = validBishopMove(board, i, j, r, c);
                else if (piece == 'q' || piece == 'Q')
                    canAttack = validQueenMove(board, i, j, r, c);
                else if (piece == 'k' || piece == 'K')
                    canAttack = validKingMove(i, j, r, c);

                if (canAttack)
                    return true;
            }
        }
    return false;
}

void calculateAIMove(char board[8][8], char player, int& sr, int& sc, int& dr, int& dc)
{
    int moves[500][4];
    int count = 0;

    // Collect all valid moves
    for (int i = 0; i < 8; i++)
        for (int j = 0; j < 8; j++)
        {
            bool isAIPiece;
            if (player == 'W')
                isAIPiece = isWhite(board, i, j);
            else
                isAIPiece = isBlack(board, i, j);

            if (isAIPiece)
            {
                for (int di = 0; di < 8; di++)
                    for (int dj = 0; dj < 8; dj++)
                    {
                        if (isValidMove(board, i, j, di, dj, player))
                        {
                            moves[count][0] = i;
                            moves[count][1] = j;
                            moves[count][2] = di;
                            moves[count][3] = dj;
                            count++;
                        }
                    }
            }
        }

    if (count == 0)
        return;

    char opponent;
    if (player == 'W') {
        opponent = 'B';
    }
    else {
        opponent = 'W';
    }
        

    // Safe captures
    for (int i = 0; i < count; i++)
    {
        int tr = moves[i][2];
        int tc = moves[i][3];
        if (board[tr][tc] != '.' && !isUnderAttack(board, tr, tc, opponent))
        {
            sr = moves[i][0];
            sc = moves[i][1];
            dr = moves[i][2];
            dc = moves[i][3];
            return;
        }
    }

    // Any capture
    for (int i = 0; i < count; i++)
    {
        if (board[moves[i][2]][moves[i][3]] != '.')
        {
            sr = moves[i][0];
            sc = moves[i][1];
            dr = moves[i][2];
            dc = moves[i][3];
            return;
        }
    }

    // Priority 3: Castling
    for (int i = 0; i < count; i++)
    {
        char piece = board[moves[i][0]][moves[i][1]];
        if ((piece == 'k' || piece == 'K') && abs(moves[i][3] - moves[i][1]) == 2)
        {
            sr = moves[i][0];
            sc = moves[i][1];
            dr = moves[i][2];
            dc = moves[i][3];
            return;
        }
    }

    
    for (int i = 0; i < count; i++)
    {
        int targetRow = moves[i][2];
        if ((player == 'B' && targetRow >= 4) || (player == 'W' && targetRow <= 3))
        {
            sr = moves[i][0];
            sc = moves[i][1];
            dr = moves[i][2];
            dc = moves[i][3];
            return;
        }
    }

    // Random move
    int r = rand() % count;
    sr = moves[r][0];
    sc = moves[r][1];
    dr = moves[r][2];
    dc = moves[r][3];
}

// MAIN LOOP

int main()
{
    srand(time(0));

    char board[8][8];
    char currentPlayer = 'W';
    bool vsAI = false;
    char aiPlayer = 'B';

    system("cls");
    color(14);
    cout << "========================================\n";
    cout << "        WELCOME TO CHESS GAME\n";
    cout << "========================================\n\n";
    color(7);

    cout << "1. New Game\n";
    cout << "2. New Game (Human vs AI)\n";
    cout << "3. Load Saved Game\n";
    cout << "\nSelect option (1/2/3): ";

    int choice;
    cin >> choice;

    if (choice == 3)
    {
        if (!loadGame(board, currentPlayer))
        {
            initializeBoard(board);
            saveToHistory(board, currentPlayer);
        }
    }
    else
    {
        if (choice == 2)
        {
            vsAI = true;
            aiPlayer = 'B';
        }

        initializeBoard(board);
        historyIndex = 0;
        maxHistory = 0;
        whiteKingMoved = blackKingMoved = false;
        whiteRookLeftMoved = whiteRookRightMoved = false;
        blackRookLeftMoved = blackRookRightMoved = false;

        saveToHistory(board, currentPlayer);
    }

    bool gameOver = false;

    while (!gameOver)
    {
        system("cls");
        displayBoard(board);

        if (isCheck(board, currentPlayer))
        {
            color(12);
            cout << "\nCHECK!\n";
            color(7);
        }

        if (!hasLegalMoves(board, currentPlayer))
        {
            if (isCheck(board, currentPlayer))
            {
                color(12);
                cout << "\nCHECKMATE! ";
                if (currentPlayer == 'W')
                    cout << "Black Wins!\n";
                else
                    cout << "White Wins!\n";
            }
            else
            {
                color(14);
                cout << "\nSTALEMATE! Draw game.\n";
            }
            color(7);
            break;
        }

        //  AI TURN 
        if (vsAI && currentPlayer == aiPlayer)
        {
            Sleep(700);
            int sr, sc, dr, dc;
            calculateAIMove(board, currentPlayer, sr, sc, dr, dc);

            char piece = board[sr][sc];

            // Castling rook move
            if ((piece == 'k' || piece == 'K') && abs(dc - sc) == 2)
            {
                if (dc == 6)
                {
                    board[sr][5] = board[sr][7];
                    board[sr][7] = '.';
                }
                else
                {
                    board[sr][3] = board[sr][0];
                    board[sr][0] = '.';
                }
            }

            board[dr][dc] = piece;
            board[sr][sc] = '.';

            handlePawnPromotion(board, dr, dc);

            if (piece == 'k') whiteKingMoved = true;
            if (piece == 'K') blackKingMoved = true;
            if (piece == 'r' && sr == 7 && sc == 0) whiteRookLeftMoved = true;
            if (piece == 'r' && sr == 7 && sc == 7) whiteRookRightMoved = true;
            if (piece == 'R' && sr == 0 && sc == 0) blackRookLeftMoved = true;
            if (piece == 'R' && sr == 0 && sc == 7) blackRookRightMoved = true;

            saveToHistory(board, currentPlayer);

            if (currentPlayer == 'W')
                currentPlayer = 'B';
            else
                currentPlayer = 'W';

            continue;
        }

        //  HUMAN TURN 
        cout << "\n";
        if (currentPlayer == 'W')
            cout << "White";
        else
            cout << "Black";
        cout << "'s Turn\n";

        cout << "U = Undo | R = Redo | H = Hint | S = Save | Q = Quit\n";
        cout << "Any other key = Move : ";

        char choice;
        cin >> choice;

        if (choice == 'U' || choice == 'u')
        {
            if (historyIndex > 1)
            {
                historyIndex -= 2;
                loadFromHistory(board, currentPlayer, historyIndex);
                historyIndex++;
            }
            continue;
        }

        if (choice == 'R' || choice == 'r')
        {
            if (historyIndex < maxHistory)
            {
                loadFromHistory(board, currentPlayer, historyIndex);
                historyIndex++;
            }
            continue;
        }

        if (choice == 'S' || choice == 's')
        {
            saveGame();
            continue;
        }

        if (choice == 'Q' || choice == 'q')
        {
            cout << "Game exited.\n";
            break;
        }

        int sr, sc, dr, dc;
        takeSource(sr, sc);
        takeDestination(dr, dc);

        sr--; sc--; dr--; dc--;

        if (!inBounds(sr, sc) || !inBounds(dr, dc))
            continue;

        bool ownsPiece =
            (currentPlayer == 'W' && isWhite(board, sr, sc)) ||
            (currentPlayer == 'B' && isBlack(board, sr, sc));

        if (!ownsPiece)
            continue;

        if (choice == 'H' || choice == 'h')
        {
            displayAllMoves(board, sr, sc, currentPlayer);
            continue;
        }

        if (!isValidMove(board, sr, sc, dr, dc, currentPlayer))
            continue;

        char piece = board[sr][sc];

        // Handle castling rook movement
        if ((piece == 'k' || piece == 'K') && abs(dc - sc) == 2)
        {
            if (dc == 6)
            {
                board[sr][5] = board[sr][7];
                board[sr][7] = '.';
            }
            else
            {
                board[sr][3] = board[sr][0];
                board[sr][0] = '.';
            }
        }

        board[dr][dc] = piece;
        board[sr][sc] = '.';

        handlePawnPromotion(board, dr, dc);

        if (piece == 'k') whiteKingMoved = true;
        if (piece == 'K') blackKingMoved = true;
        if (piece == 'r' && sr == 7 && sc == 0) whiteRookLeftMoved = true;
        if (piece == 'r' && sr == 7 && sc == 7) whiteRookRightMoved = true;
        if (piece == 'R' && sr == 0 && sc == 0) blackRookLeftMoved = true;
        if (piece == 'R' && sr == 0 && sc == 7) blackRookRightMoved = true;

        saveToHistory(board, currentPlayer);

        if (currentPlayer == 'W')
            currentPlayer = 'B';
        else
            currentPlayer = 'W';
    }

    system("pause");
    return 0;
}