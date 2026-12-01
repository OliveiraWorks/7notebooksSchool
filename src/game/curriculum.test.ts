import test from 'node:test';
import assert from 'node:assert/strict';
import { CURRICULUM_NOTEBOOKS, type MathSubject } from './curriculum';
import { parseBrazilianMathInput, validateMathAnswer } from './mathValidator';

test('curriculum contains exactly 7 notebooks with 3 questions each covering all 3 official subjects', () => {
  assert.equal(CURRICULUM_NOTEBOOKS.length, 7);

  const officialSubjects = new Set<MathSubject>([
    'Geometria Espacial',
    'Probabilidade',
    'Estatística',
  ]);

  CURRICULUM_NOTEBOOKS.forEach((nb, idx) => {
    assert.equal(nb.notebookNumber, idx + 1);
    assert.equal(nb.questions.length, 3);

    const subjectsInNotebook = new Set(nb.questions.map((q) => q.subject));
    assert.equal(subjectsInNotebook.size, 3, `Notebook ${nb.notebookNumber} must cover all 3 subjects`);
    for (const s of subjectsInNotebook) {
      assert.ok(officialSubjects.has(s));
    }
  });
});

test('corrupted question mechanic: Notebook 1 has 0 corrupted, Notebooks 2-7 have 1 corrupted with rotated subjects', () => {
  // Notebook 1: all 3 normal and solvable
  const nb1Corrupted = CURRICULUM_NOTEBOOKS[0].questions.filter((q) => q.isCorrupted);
  assert.equal(nb1Corrupted.length, 0);

  // Notebooks 2-7: exactly 1 corrupted each, rotating subjects without repeating consecutively
  const corruptedSubjects: MathSubject[] = [];
  for (let i = 1; i < CURRICULUM_NOTEBOOKS.length; i++) {
    const nb = CURRICULUM_NOTEBOOKS[i];
    const corrupted = nb.questions.filter((q) => q.isCorrupted);
    const normal = nb.questions.filter((q) => !q.isCorrupted);
    assert.equal(corrupted.length, 1, `Notebook ${nb.notebookNumber} must have 1 corrupted question`);
    assert.equal(normal.length, 2, `Notebook ${nb.notebookNumber} must have 2 normal questions`);
    corruptedSubjects.push(corrupted[0].subject);
  }

  // No consecutive repeats and balanced 2-2-2 across subjects
  for (let i = 1; i < corruptedSubjects.length; i++) {
    assert.notEqual(corruptedSubjects[i], corruptedSubjects[i - 1]);
  }
  const counts = new Map<MathSubject, number>();
  for (const s of corruptedSubjects) {
    counts.set(s, (counts.get(s) ?? 0) + 1);
  }
  assert.equal(counts.get('Geometria Espacial'), 2);
  assert.equal(counts.get('Probabilidade'), 2);
  assert.equal(counts.get('Estatística'), 2);
});

test('Brazilian decimal, fraction, percentage, and unit parsing works cleanly', () => {
  assert.equal(parseBrazilianMathInput('125,6', 'number'), 125.6);
  assert.equal(parseBrazilianMathInput('125,6 cm³', 'number'), 125.6);
  assert.equal(parseBrazilianMathInput('64 cm3', 'number'), 64);
  assert.equal(parseBrazilianMathInput('54 m²', 'number'), 54);
  assert.equal(parseBrazilianMathInput('1/2', 'probability'), 0.5);
  assert.equal(parseBrazilianMathInput('50%', 'probability'), 0.5);
  assert.equal(parseBrazilianMathInput('0,25', 'probability'), 0.25);
  assert.equal(parseBrazilianMathInput('5/20', 'probability'), 0.25);
  assert.equal(parseBrazilianMathInput('80%', 'probability'), 0.8);
  assert.equal(parseBrazilianMathInput('abc', 'number'), null);
  assert.equal(parseBrazilianMathInput('1/0', 'probability'), null);
});

test('all 15 normal curriculum questions validate expected Brazilian answers and corrupted questions always fail', () => {
  const sampleValidAnswers: Record<string, string[]> = {
    'n1-q1': ['64', '64 cm³', '64cm3'],
    'n1-q2': ['1/2', '0,5', '50%'],
    'n1-q3': ['8', '8,0'],
    'n2-q1': ['3/6', '1/2', '50%', '0,5'],
    'n2-q2': ['15', '15 anos'],
    'n3-q1': ['60', '60 cm³'],
    'n3-q2': ['18', '18 min'],
    'n4-q1': ['54', '54 m²', '54m2'],
    'n4-q2': ['3/10', '0,3', '30%'],
    'n5-q1': ['8', '8 livros'],
    'n5-q2': ['80%', '0,8', '4/5'],
    'n6-q1': ['125,6', '125.6', '125,6 cm³'],
    'n6-q2': ['8'],
    'n7-q1': ['60', '60 cm³'],
    'n7-q2': ['5/20', '1/4', '0,25', '25%'],
  };

  let normalCount = 0;
  let corruptedCount = 0;

  for (const nb of CURRICULUM_NOTEBOOKS) {
    for (const q of nb.questions) {
      if (q.isCorrupted) {
        corruptedCount++;
        const res = validateMathAnswer(q, '42');
        assert.equal(res.isCorrect, false);
        assert.equal(res.isCorrupted, true);
      } else {
        normalCount++;
        const answers = sampleValidAnswers[q.id];
        assert.ok(answers && answers.length > 0, `Missing test answers for ${q.id}`);
        for (const a of answers) {
          const res = validateMathAnswer(q, a);
          assert.equal(res.isCorrect, true, `Expected "${a}" to be valid for ${q.id}`);
        }
        const wrongRes = validateMathAnswer(q, '99999');
        assert.equal(wrongRes.isCorrect, false);
      }
    }
  }

  assert.equal(normalCount, 15);
  assert.equal(corruptedCount, 6);
});
