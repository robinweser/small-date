const PATTERN_REGEX = /dd? MMMM(?!M)|(M|y|d|D|h|H|m|s|S|G|Z|P|a)+/g
const ESCAPE_REGEX = /\\"|"((?:\\"|[^"])*)"|(\+)/g

const optionNames = {
  y: 'year',
  M: 'month',
  d: 'day',
  D: 'weekday',
  S: 'fractionalSecondDigits',
  G: 'era',
  Z: 'timeZoneName',
  P: 'dayPeriod',
  a: 'hour12',
  h: 'hour',
  H: 'hour',
  m: 'minute',
  s: 'second',
}

const values = {
  y: ['numeric', '2-digit', undefined, 'numeric'],
  M: ['narrow', '2-digit', 'short', 'long'],
  d: ['numeric', '2-digit'],
  D: ['narrow', 'short', 'long'],
  S: [1, 2, 3],
  G: ['narrow', 'short', 'long'],
  Z: ['short', 'long'],
  P: ['narrow', 'short', 'long'],
  a: [true],
  h: ["numeric", "2-digit"],
  H: ["numeric", "2-digit"],
  m: ["numeric", "2-digit"],
  s: ["numeric", "2-digit"],
}

function padIf(condition, value, length) {
  return condition && length === 2 && value / 10 < 1 ? '0' + value : value
}

function formatType(date, type, length, { locale, timeZone } = {}) {
  const option = optionNames[type]
  const value = values[type][length - 1]

  if (!value) {
    return
  }

  const options = {
    [option]: value,
    timeZone,
  }

  if (type === 'a') {
    return Intl.DateTimeFormat(locale, {
      ...options,
      hour: 'numeric',
    })
      .formatToParts(date)
      .pop().value
  }

  if (type === 'G' || type === 'Z') {
    return Intl.DateTimeFormat(locale, options).formatToParts(date).pop().value
  }

  if (type === 'H' || type === 'h') {
    return Intl.DateTimeFormat('en-GB', {
      ...options,
      hourCycle: type === "H" ? "h23" : "h11"
    }).format(date).toLocaleLowerCase().replace(" am", "").replace(" pm", "")
  }

  return padIf(['m', 's'].includes(type) && value === '2-digit', Intl.DateTimeFormat(locale, options).format(date), 2)
}

export default function format(date, pattern, config) {
  return pattern
    .split(ESCAPE_REGEX)
    .filter((sub) => sub !== undefined)
    .map((sub, index) => {
      // keep escaped strings as is
      if (index % 2 !== 0) {
        return sub
      }

      return sub.replace(PATTERN_REGEX, (match) => {
        if (match.endsWith(' MMMM')) {
          const length = match.indexOf(' ')
          const { locale, timeZone } = config || {}
          const formatter = Intl.DateTimeFormat(locale, {
            day: values.d[length - 1],
            month: 'long',
            timeZone,
          })
          // Let Intl choose the month case and separator without reordering tokens.
          if (formatter.formatToParts(date)[0].type === 'day') {
            return formatter.format(date)
          }
          return (
            formatType(date, 'd', length, config) +
            ' ' +
            formatType(date, 'M', 4, config)
          )
        }

        const type = match.charAt(0)
        return formatType(date, type, match.length, config) || match
      })
    })
    .join('')
}
