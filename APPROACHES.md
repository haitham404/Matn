# From Voice to a Colored Word

The question that drove the design was: "How can I show the word early while still giving the engine a chance to correct itself?" An example from testing: the engine first suggested "أمداه" and then went back and wrote "أبدأ". Had we judged the first guess, we would have flagged a word the student pronounced correctly.

## 1. Choosing the recognition approach

| Approach | What did we learn from it? |
| --- | --- |
| Web Speech API | We started with it to prototype the idea quickly. Result timing and control over processing were affected by the browser and the available service. |
| Tilawa | We studied matching sounds against a reference text. Adapting it to the mutun requires work on phonetic representation and texts. This engine is not included in the package. |
| TinyASR | We chose it because it produces updatable Arabic text locally. We run the prebuilt WebAssembly version and separate recognition from the recitation rules. |

## 2. Two paths for the same audio

The `listen` function in app.js connects the microphone to the mic.js processor. Audio is converted to mono samples at 16 kHz and sent in chunks of about 40 ms. Chunk timing is not word appearance timing.

- **Streaming** keeps the session context. In `events` we replace the temporary part with every partial and add committed words on commit. If a `replace` arrives, we rebuild the session's committed text. This way, correcting "الحمد" to "بالحمد" changes the same position.
- **Fast Preview** runs a second copy of the same engine in an independent Worker. The `feed` function keeps roughly the last 1.2 seconds and uses 0.96 seconds at the start. It tries to start a new read after at least 120 ms, provided there is audio and the previous read has finished. Words near the cursor help the engine as context. `preview` reveals provisional matches up to four words ahead of the main path.

The second path increases memory and CPU usage. If it fails to run, the main path continues. Using text as a cue may favor the expected word even if the spoken word is different, so preview alone does not determine the final result.

## 3. Matching and repetition

We first tried word-sequence alignment with insertion, deletion, and substitution costs. The problem appeared when the student repeated a whole hemistich to recall what follows. In the current version, `trace` re-traces the text on every update.

1. `norm` removes diacritics and elongation (tatweel) and unifies some letter forms for comparison, leaving the displayed text fully vocalized.
2. If the word matches, we advance. If the engine splits the word into two parts, we test their concatenation.
3. If a previous match appears, we search backwards for the start of a distinctive hemistich or two consecutive words. We move the cursor back and cancel the marks of the repeated part. Repeating "محمد خير نبي أرسلا" ends at the position of "وذي", and it stays hidden in blind recitation until you recite it or request help.
4. If you return to the beginning of the poem after starting the session from a later verse, matching the first two words allows returning to the start.

## 4. Early alerting

If you say "محمد أفضل نبي", the appearance of "نبي" after the mismatch helps us locate "خير". We show the reference word in red. The `checkQuick` function compares short readings, and `trace` benefits from the words after it. We postpone judging parts of similar words, and limit the succession of alerts caused by a single mistake. If the result is corrected, the color is removed. Sometimes the alert is late or wrong, especially when pausing on a single word.

## 5. How did we test?

We replayed the video audio at its original speed to compare the first version with the fast-preview version. In one run, the words of the first verse appeared earlier by about one second on average. That is the difference in appearance timing between the two versions in the same recording, not a measurement of the time between the end of each word and its appearance, nor a guarantee for all devices.

Then we used repeated and reordered segments of the recording to test resuming a hemistich, returning to the start, and deliberate mismatch. The test.cjs file checks matching behavior with simulated texts, including repeating each of the 34 verses. Only the original video is included; the composite clips were for internal testing.

## 6. Reducing false alerts

The `reconcile` function compares updates with words previously recognized during the attempt. If an old word changes or readings diverge, a dashed gray line appears instead of red. In blind recitation, the word stays hidden if it has not been recognized before. An uncertain word does not increase the match count or the error count. When you repeat a hemistich, a new attempt starts from the return position. This weighting may delay or miss some real errors. In the first verse of al-Tawhid only, the speech engine's spellings "أحمده" and "يفرده" were accepted as alternatives, and the displayed matn text did not change.

## 7. Confirming a mismatch

We required two readings from the same model to agree across two different contexts, with verification of the word's position, before triggering the alert. If the short reading is unavailable, or there is not enough context—such as the last word in the session—the mismatch may remain unconfirmed with no alert. Correctness of memorization cannot be judged from the engine's output alone.
