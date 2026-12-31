# Step 10: Color grading (the final and most important step)

**Goal:** every picture looks shot by one camera crew in Hyderabad, not drawn by a computer. The grade ties the nine steps before it together.

**Problem now:** leaves are neon green. The evening sky is purple and the shadows are pinkish grey. Under the metro line at night it is as bright as day. Rain has no mood of its own. Bright colours go flat or change their hue. Phones on low quality get no grade at all.

**Build**
1. **Film curve of our own** in place of the standard one, for every quality level, phones included: a soft foot, a straight middle, a long shoulder. Partly on brightness instead of on each colour, so that lamps, sunsets and tail lights keep their hue.
2. **Six looks:** day, evening and night, each dry and wet. Each has its own white balance, exposure, contrast, colour strength, tint of shadows and of highlights, glow, edge shade and grain.
   - Day: warm, dusty sun, neutral shadows. Day in rain: cool, soft, less colour.
   - Evening: golden highlights against blue-green shadows. Evening in rain: slate blue with warm lamps.
   - Night: deep blue-black shadows, amber lamps, strong contrast. Night in rain: the same, cooler and glossier.
3. **Leaves:** pull pure greens towards olive, leave all other colours alone.
4. **Eye:** exposure follows the brightness of the picture slowly and within narrow limits, so a dark underpass opens up and night stays night.
5. **Grain:** very fine, stronger in the dark, hides colour steps.

**Limits:** no measurable cost. No crushed blacks or burnt-out whites. Readable road at night.

**Accept when:** under 1% of a normal picture is fully black or fully white, the exposure settles without pumping, all levels are about equally bright, and all tests pass.

## Result
- **Speed**, old and new version in turn at six places: day 112.9 to 113.1 fps, rainy night 93.1 to 89.7. The rainy night runs of the same version differ by more than that, so a small cost there cannot be ruled out.
- **Limits** (`tools/tests/grade.js`), six looks at nine places: no picture has fully black or fully white areas. Exposure moves between 0.7 and 1.25 and comes to rest without pumping. Low quality is within about 11% of high in brightness.
- **Rounds:** the first version was too bright and flat, and the sunset burnt out. In the second, the test showed the exposure stuck at its upper limit nearly everywhere, so it did nothing. Each look is now set from measured brightness.
- Also fixed: the chase camera could sit inside a street stall.
- **Known limits:** low quality (phones) gets the film curve but not the looks, the leaf correction or the automatic exposure.