import { lazy } from 'react'
import { Link } from 'react-router'
import { motion } from 'motion/react'
import { AFTER, lesson, LESSONS } from '../content/lessons'
import { lab } from '../content/labs'
import { LESSON_SHAPE, LOOKS, WORD } from '../beads/looks'
import { Stage, Words3, type Story } from '../beads/Stage'
import { Shout } from '../ui/Cta'
import { LessonMap, nextLesson } from '../ui/LessonMap'
import { getDone, useTitle } from '../ui/hooks'
import { glideTo } from '../ui/glide'
import { Words } from '../ui/Rise'

const Beads = lazy(() => import('../beads/Shared')), IDS = ['path', ...LESSONS.map((l) => LESSON_SHAPE[l.id])], LOOK = IDS.map((id) => LOOKS[id]), BIG = ['', ...LESSONS.map((l) => WORD[l.id])]
const stories = (done: string[]): Story[] => LESSONS.map((l) => ({ id: l.id, name: l.title, see: LOOKS[LESSON_SHAPE[l.id]].see, body: (a, b) => <>
  <motion.p className="who" style={{ y: a }}>{done.includes(l.id) ? 'You have finished this one' : AFTER[l.id] ? `Comes after ${lesson(AFTER[l.id]!)!.title.toLowerCase()}` : 'Nothing to read first'}</motion.p><motion.h2 style={{ y: a }}>{l.title}</motion.h2><motion.p className="lead" style={{ y: b }}>{l.lead}</motion.p>
  <motion.div className="acts" style={{ y: b }}><Shout to={`/learn/${l.id}`}>{done.includes(l.id) ? 'Read it again' : 'Open the lesson'}</Shout><Link className="link" to={`/labs/${l.labId}`}>{lab(l.labId)!.name}</Link></motion.div></> }))
export default function Learn() {
  useTitle('Learn'); const done = getDone(), next = nextLesson()
  return <><Stage beads={Beads} ids={IDS} plates={LOOK} stories={stories(done)} label="Lessons" behind={(at) => <Words3 at={at} words={BIG} />} open={<><Words as="h1" now>Learn</Words><p className="lead">Six lessons on one path. {done.length ? `You have finished ${done.length} of ${LESSONS.length}.` : 'Scroll to walk along it, or go straight in.'}</p>
    <div className="acts"><Shout to={next ? `/learn/${next.id}` : '/labs'}>{next ? `${done.length ? 'Continue with' : 'Start with'} ${next.title.toLowerCase()}` : 'Go to the labs'}</Shout><Link className="link" to="#map" onClick={() => glideTo(document.getElementById('map')!)}>See the map</Link></div></>} />
    <section id="map" className="wrap after"><Words>Which lesson builds on which</Words><LessonMap /></section></>
}
