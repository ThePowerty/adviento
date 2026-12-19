import marvel from './marvel.json' with { type: 'json' }
import anime from './anime.json' with { type: 'json' }
import openings from './openings.json' with { type: 'json' }
import maomao from './maomao.json' with { type: 'json' }
import murdles from './murdles.json' with { type: 'json' }

export const questionLibrary = { marvel, anime, openings, maomao, murdles }

export const quizLimits = {
  marvel: 12,
  anime: 20,
  openings: 6,
  maomao: 5,
  murdles: 3,
  murdokus: 2,
}

function shuffled(items) {
  const result = [...items]
  for (let index = result.length - 1; index > 0; index--) {
    const other = Math.floor(Math.random() * (index + 1))
    ;[result[index], result[other]] = [result[other], result[index]]
  }
  return result
}

function sample(items, count, previousIds) {
  const candidates = shuffled(items)
  const fresh = candidates.filter((question) => !previousIds.has(question.id))
  const repeated = candidates.filter((question) => previousIds.has(question.id))
  return [...fresh, ...repeated].slice(0, count)
}

const murdleQuestions = murdles.filter((question) => question.kind === 'murdle')
const murdokuQuestions = murdles.filter((question) => question.kind === 'murdoku')

export function selectQuestions(kind, previousQuestions = [], playableOpeningIds) {
  const previousIds = new Set(previousQuestions.map((question) => question.id))
  let questions

  if (kind === 'murdles') {
    questions = [
      ...sample(murdleQuestions, quizLimits.murdles, previousIds),
      ...sample(murdokuQuestions, quizLimits.murdokus, previousIds),
    ]
  } else if (kind === 'openings' && playableOpeningIds) {
    questions = sample(openings.filter((question) => playableOpeningIds.has(question.youtubeId)), quizLimits.openings, previousIds)
  } else {
    questions = sample(questionLibrary[kind], quizLimits[kind], previousIds)
  }

  return shuffled(questions).map((question) => question.options
    ? { ...question, options: shuffled(question.options) }
    : question)
}

export const animeSeriesCount = new Set(anime.map((question) => question.series)).size
export const animeQuestionCount = Math.min(anime.length, quizLimits.anime)
