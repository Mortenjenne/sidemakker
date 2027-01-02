# Seats are found with an exact method, not by trying at random

The prototype tried at random and gave up after 80 attempts, so it could call rules impossible when they weren't. The app uses Edmonds' blossom algorithm (`src/seating/matching.ts`), so "that can't be done" is always true, and as few old neighbours as possible meet again. It is harder to read, so the tests compare it with trying every way. The hardest made-up classes of 30 took 76 ms, and most take a few.
