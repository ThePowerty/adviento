import assert from 'node:assert/strict'
import { readdirSync } from 'node:fs'
import { test } from 'node:test'
import { animeQuestionCount, questionLibrary, quizLimits, selectQuestions } from './index.js'

test('all questions have unique ids and valid answer options', () => {
  const ids = new Set()
  const videos = new Set()
  const crypticAnswers = new Set()
  const caseCodes = new Set()
  for (const [kind, bank] of Object.entries(questionLibrary)) {
    assert.ok(bank.length > 0, kind)
    for (const question of bank) {
      assert.ok(question.id && !ids.has(question.id), question.id)
      ids.add(question.id)

      if (question.options) {
        assert.ok(question.options.length >= 2, question.id)
        assert.equal(new Set(question.options).size, question.options.length, question.id)
        assert.ok(question.options.includes(question.answer ?? question.series), question.id)
      }

      if (kind === 'openings') {
        assert.match(question.youtubeId, /^[A-Za-z0-9_-]{11}$/)
        assert.ok(!videos.has(question.youtubeId), question.id)
        videos.add(question.youtubeId)
        assert.ok(question.start >= 0 && question.end > question.start, question.id)
      }

      if (kind === 'maomao') {
        const letters = question.letters.replace(/[^A-Z]/g, '').split('').sort().join('')
        assert.equal(letters, question.answer.split('').sort().join(''), question.id)
        assert.ok(!crypticAnswers.has(question.answer), question.id)
        crypticAnswers.add(question.answer)
        assert.ok(question.clue.endsWith(`(${question.answer.length})`), question.id)
      }

      if (kind === 'murdles') {
        assert.ok(!caseCodes.has(question.code), question.id)
        caseCodes.add(question.code)
      }

      if (question.kind === 'murdle') {
        for (const group of question.groups) {
          assert.ok(group.options.includes(question.answer[group.id]), question.id)
        }
      }
    }
  }
})

test('a replay avoids questions from the immediately preceding round', () => {
  for (const kind of Object.keys(questionLibrary)) {
    const first = selectQuestions(kind)
    const second = selectQuestions(kind, first)
    const firstIds = new Set(first.map((question) => question.id))

    assert.equal(second.length, first.length, kind)
    assert.equal(new Set(second.map((question) => question.id)).size, second.length, kind)
    assert.ok(second.every((question) => !firstIds.has(question.id)), kind)

    const fallback = selectQuestions(kind, questionLibrary[kind])
    assert.equal(fallback.length, first.length, kind)
    assert.equal(new Set(fallback.map((question) => question.id)).size, fallback.length, kind)
  }
})

test('anime quiz covers every opening series with at least 15 distinct questions', () => {
  const openingSeries = new Set(questionLibrary.openings.map((question) => question.series))
  const animeSeries = new Set(questionLibrary.anime.map((question) => question.series))

  for (const series of openingSeries) assert.ok(animeSeries.has(series), series)

  for (const series of animeSeries) {
    const questions = questionLibrary.anime.filter((question) => question.series === series)
    assert.ok(questions.length >= 15, series)
    assert.equal(new Set(questions.map((question) => question.question)).size, questions.length, series)
  }

  assert.equal(animeQuestionCount, 20)
})

test('opening rounds only include playable questions when availability is supplied', () => {
  const localIds = new Set(questionLibrary.openings.slice(0, 8).map((question) => question.youtubeId))
  const first = selectQuestions('openings', [], localIds)
  const second = selectQuestions('openings', first, localIds)

  assert.equal(first.length, quizLimits.openings)
  assert.equal(second.length, quizLimits.openings)
  assert.ok([...first, ...second].every((question) => localIds.has(question.youtubeId)))
  assert.equal(new Set([...first, ...second].map((question) => question.youtubeId)).size, localIds.size)
  assert.deepEqual(selectQuestions('openings', [], new Set()), [])
})

test('all installed opening MP3s have a question and are sampled locally', () => {
  const localIds = new Set(readdirSync(new URL('../openings/', import.meta.url))
    .filter((name) => name.endsWith('.mp3'))
    .map((name) => name.slice(0, -4)))
  const libraryIds = new Set(questionLibrary.openings.map((question) => question.youtubeId))
  assert.ok(localIds.size >= quizLimits.openings * 2)
  assert.deepEqual([...libraryIds].sort(), [...localIds].sort())
  const first = selectQuestions('openings', [], localIds)
  const second = selectQuestions('openings', first, localIds)
  assert.equal(first.length, quizLimits.openings)
  assert.equal(second.length, quizLimits.openings)
  assert.ok([...first, ...second].every((question) => localIds.has(question.youtubeId)))
  assert.ok(second.every((question) => !first.some((previous) => previous.id === question.id)))
})

test('a new round samples different questions without repetition or library mutation', (context) => {
  const initial = JSON.stringify(questionLibrary)
  const random = context.mock.method(Math, 'random', () => 0)
  const first = Object.fromEntries(Object.keys(questionLibrary).map((kind) => [kind, selectQuestions(kind)]))
  random.mock.mockImplementation(() => 0.9999)
  const second = Object.fromEntries(Object.keys(questionLibrary).map((kind) => [kind, selectQuestions(kind)]))
  const expected = {
    marvel: quizLimits.marvel,
    anime: animeQuestionCount,
    openings: quizLimits.openings,
    maomao: quizLimits.maomao,
    murdles: quizLimits.murdles + quizLimits.murdokus,
  }

  for (const [kind, round] of Object.entries(first)) {
    assert.equal(round.length, expected[kind])
    assert.equal(new Set(round.map((question) => question.id)).size, round.length)
    assert.notDeepEqual(
      round.map((question) => question.id).sort(),
      second[kind].map((question) => question.id).sort(),
      kind,
    )
  }

  for (const round of [first, second]) {
    assert.equal(round.murdles.filter((question) => question.kind === 'murdle').length, quizLimits.murdles)
    assert.equal(round.murdles.filter((question) => question.kind === 'murdoku').length, quizLimits.murdokus)
  }

  const shared = first.anime.find((question) => second.anime.some((other) => other.id === question.id))
  assert.notDeepEqual(shared.options, second.anime.find((question) => question.id === shared.id).options)
  assert.equal(JSON.stringify(questionLibrary), initial)
})

function permutations(values) {
  if (values.length === 0) return [[]]
  return values.flatMap((value, index) =>
    permutations(values.filter((_, position) => position !== index)).map((tail) => [value, ...tail]),
  )
}

function relationMatches(assignment, relation) {
  const { left, right, match } = relation
  const linked = assignment.some((row) =>
    row[left.group] === left.value && row[right.group] === right.value,
  )
  return linked === match
}

function clueMatches(assignment, clue) {
  if (clue.exactlyOne) {
    return clue.exactlyOne.filter((relation) => relationMatches(assignment, relation)).length === 1
  }
  return relationMatches(assignment, clue)
}

test('each Murdle has one complete deduction and the correct target', () => {
  for (const puzzle of questionLibrary.murdles.filter((question) => question.kind === 'murdle')) {
    const groups = Object.fromEntries(puzzle.groups.map((group) => [group.id, group.options]))
    const { target, constraints } = puzzle.logic
    const solutions = []
    assert.equal(constraints.length, puzzle.clues.length, puzzle.code)
    assert.equal(groups.suspect.length, groups.place.length, puzzle.code)
    assert.equal(groups.suspect.length, groups.object.length, puzzle.code)

    for (const places of permutations(groups.place)) {
      for (const objects of permutations(groups.object)) {
        const assignment = groups.suspect.map((suspect, index) => ({
          suspect,
          place: places[index],
          object: objects[index],
        }))
        if (constraints.every((clue) => clueMatches(assignment, clue))) solutions.push(assignment)
      }
    }

    assert.equal(solutions.length, 1, puzzle.code)
    const answer = solutions[0].find((row) => row[target.group] === target.value)
    assert.deepEqual(answer, puzzle.answer, puzzle.code)
  }
})

test('each Murdoku has exactly one solution matching the answer key', () => {
  const uniqueSolutions = new Set()
  for (const puzzle of questionLibrary.murdles.filter((question) => question.kind === 'murdoku')) {
    assert.equal(puzzle.solution.length, 16, puzzle.code)
    assert.ok(!uniqueSolutions.has(puzzle.solution.join('')), puzzle.code)
    uniqueSolutions.add(puzzle.solution.join(''))
    const grid = puzzle.solution.map((value, index) => puzzle.givens.includes(index) ? value : null)
    const solutions = []

    function solve() {
      const index = grid.indexOf(null)
      if (index === -1) {
        solutions.push([...grid])
        return
      }

      const row = Math.floor(index / 4)
      const column = index % 4
      const block = Math.floor(row / 2) * 2 + Math.floor(column / 2)

      for (const symbol of puzzle.symbols) {
        const conflict = grid.some((value, position) => {
          const otherRow = Math.floor(position / 4)
          const otherColumn = position % 4
          const otherBlock = Math.floor(otherRow / 2) * 2 + Math.floor(otherColumn / 2)
          return value === symbol && (row === otherRow || column === otherColumn || block === otherBlock)
        })
        if (conflict) continue
        grid[index] = symbol
        solve()
        grid[index] = null
      }
    }

    solve()
    assert.deepEqual(solutions, [puzzle.solution], puzzle.code)
  }
})
