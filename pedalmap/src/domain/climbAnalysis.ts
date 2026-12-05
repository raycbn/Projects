import type { ElevationPoint } from '@/domain/types'
import {
  medianSampleSpacingMeters,
  normalizeCyclingElevationProfile,
  smoothElevationProfile,
} from '@/lib/stats'

export type ClimbGradeBand = 'easy' | 'moderate' | 'hard' | 'very_hard' | 'extreme'

export interface ClimbKilometerSegment {
  startDistanceMeters: number
  endDistanceMeters: number
  lengthMeters: number
  gainMeters: number
  averageGradePercent: number
  maxGradePercent: number
  band: ClimbGradeBand
}

export interface DetectedClimb {
  id: string
  startDistanceMeters: number
  endDistanceMeters: number
  lengthMeters: number
  startElevationMeters: number
  endElevationMeters: number
  gainMeters: number
  averageGradePercent: number
  maxGradePercent: number
  band: ClimbGradeBand
  segments: ClimbKilometerSegment[]
}

export interface ClimbAnalysis {
  climbs: DetectedClimb[]
  totalClimbGainMeters: number
  profileResolution: 'good' | 'coarse' | 'empty'
}

const SAMPLE_STEP_METERS = 100
const SLOPE_WINDOW_METERS = 200
const MIN_DETECTION_GRADE_PERCENT = 2.2
const MIN_CLIMB_LENGTH_METERS = 500
const MIN_CLIMB_GAIN_METERS = 25
const MAX_GAP_METERS = 150
const CLIMB_SEGMENT_METERS = 1000

function gradeBand(grade: number): ClimbGradeBand {
  if (grade < 3) return 'easy'
  if (grade < 5) return 'moderate'
  if (grade < 8) return 'hard'
  if (grade < 12) return 'very_hard'
  return 'extreme'
}

function elevationAt(profile: ElevationPoint[], distanceMeters: number): number {
  if (distanceMeters <= profile[0].distanceMeters) return profile[0].elevationMeters
  const last = profile[profile.length - 1]
  if (distanceMeters >= last.distanceMeters) return last.elevationMeters

  let low = 0
  let high = profile.length - 1
  while (high - low > 1) {
    const middle = (low + high) >> 1
    if (profile[middle].distanceMeters <= distanceMeters) low = middle
    else high = middle
  }

  const a = profile[low]
  const b = profile[high]
  const span = b.distanceMeters - a.distanceMeters
  if (span <= 0) return a.elevationMeters
  const fraction = (distanceMeters - a.distanceMeters) / span
  return a.elevationMeters + (b.elevationMeters - a.elevationMeters) * fraction
}

function positiveGain(profile: ElevationPoint[], start: number, end: number): number {
  const distances = [start]
  for (const point of profile) {
    if (point.distanceMeters > start && point.distanceMeters < end) {
      distances.push(point.distanceMeters)
    }
  }
  distances.push(end)

  let gain = 0
  let previous = elevationAt(profile, distances[0])
  for (let i = 1; i < distances.length; i += 1) {
    const current = elevationAt(profile, distances[i])
    gain += Math.max(0, current - previous)
    previous = current
  }
  return gain
}

interface SlopeSample {
  start: number
  end: number
  grade: number
}

function measureSegments(
  profile: ElevationPoint[],
  start: number,
  end: number,
  slopeSamples: SlopeSample[],
): ClimbKilometerSegment[] {
  const segments: ClimbKilometerSegment[] = []

  for (let segmentStart = start; segmentStart < end; segmentStart += CLIMB_SEGMENT_METERS) {
    const segmentEnd = Math.min(end, segmentStart + CLIMB_SEGMENT_METERS)
    const lengthMeters = segmentEnd - segmentStart
    const gainMeters = positiveGain(profile, segmentStart, segmentEnd)
    const averageGradePercent = lengthMeters > 0 ? (gainMeters / lengthMeters) * 100 : 0
    const relevantSlopes = slopeSamples.filter(
      (sample) => sample.start < segmentEnd && sample.end > segmentStart,
    )
    const maxGradePercent = relevantSlopes.length
      ? Math.max(0, ...relevantSlopes.map((sample) => sample.grade))
      : averageGradePercent

    segments.push({
      startDistanceMeters: segmentStart,
      endDistanceMeters: segmentEnd,
      lengthMeters,
      gainMeters: Math.round(gainMeters),
      averageGradePercent: round1(averageGradePercent),
      maxGradePercent: round1(maxGradePercent),
      band: gradeBand(averageGradePercent),
    })
  }

  return segments
}

function round1(value: number): number {
  return Math.round(value * 10) / 10
}

/**
 * Finds sustained climbs from the route's existing elevation profile.
 *
 * Slope is measured over overlapping 200 m windows to reduce DEM noise.
 * A climb is reported only when it is at least 500 m long, gains at least
 * 25 m, and sustains a positive average gradient of at least 2.2%.
 * This detects climbs; it does not identify or name official mountain passes.
 */
export function analyseRouteClimbs(input: ElevationPoint[]): ClimbAnalysis {
  if (input.length < 2) {
    return { climbs: [], totalClimbGainMeters: 0, profileResolution: 'empty' }
  }

  const cleaned = normalizeCyclingElevationProfile(input)
    .filter(
      (point) =>
        Number.isFinite(point.distanceMeters) &&
        Number.isFinite(point.elevationMeters),
    )
    .sort((a, b) => a.distanceMeters - b.distanceMeters)
    .filter((point, index, points) =>
      index === 0 || point.distanceMeters > points[index - 1].distanceMeters,
    )

  if (cleaned.length < 2) {
    return { climbs: [], totalClimbGainMeters: 0, profileResolution: 'empty' }
  }

  const resolution = medianSampleSpacingMeters(cleaned)
  if (resolution > 150) {
    return { climbs: [], totalClimbGainMeters: 0, profileResolution: 'coarse' }
  }

  const profile = smoothElevationProfile(cleaned)
  const totalDistance = profile[profile.length - 1].distanceMeters
  if (!(totalDistance >= MIN_CLIMB_LENGTH_METERS)) {
    return { climbs: [], totalClimbGainMeters: 0, profileResolution: 'good' }
  }

  const slopes: SlopeSample[] = []
  for (let start = 0; start + SLOPE_WINDOW_METERS <= totalDistance; start += SAMPLE_STEP_METERS) {
    const end = start + SLOPE_WINDOW_METERS
    const grade = ((elevationAt(profile, end) - elevationAt(profile, start)) / SLOPE_WINDOW_METERS) * 100
    slopes.push({ start, end, grade })
  }

  const runs: Array<{ start: number; end: number; samples: SlopeSample[] }> = []
  let current: { start: number; end: number; samples: SlopeSample[] } | null = null

  for (const sample of slopes) {
    if (sample.grade >= MIN_DETECTION_GRADE_PERCENT) {
      if (current && sample.start - current.end <= MAX_GAP_METERS) {
        current.end = sample.end
        current.samples.push(sample)
      } else {
        if (current) runs.push(current)
        current = { start: sample.start, end: sample.end, samples: [sample] }
      }
      continue
    }

    if (current && sample.start - current.end > MAX_GAP_METERS) {
      runs.push(current)
      current = null
    }
  }
  if (current) runs.push(current)

  const climbs: DetectedClimb[] = []
  for (const run of runs) {
    // Slope windows are centred on the actual grade change. Trim half a window
    // from interior boundaries so a short ramp is not inflated by its lead-in/out.
    const startDistanceMeters = run.start <= 0
      ? 0
      : Math.min(totalDistance, run.start + SLOPE_WINDOW_METERS / 2)
    const endDistanceMeters = run.end >= totalDistance
      ? totalDistance
      : Math.max(startDistanceMeters, run.end - SLOPE_WINDOW_METERS / 2)
    const lengthMeters = endDistanceMeters - startDistanceMeters
    if (lengthMeters < MIN_CLIMB_LENGTH_METERS) continue

    const gainMeters = positiveGain(profile, startDistanceMeters, endDistanceMeters)
    const averageGradePercent = (gainMeters / lengthMeters) * 100
    if (gainMeters < MIN_CLIMB_GAIN_METERS || averageGradePercent < MIN_DETECTION_GRADE_PERCENT) {
      continue
    }

    const maxGradePercent = Math.max(0, ...run.samples.map((sample) => sample.grade))
    const segments = measureSegments(profile, startDistanceMeters, endDistanceMeters, run.samples)

    climbs.push({
      id: `climb-${climbs.length + 1}-${Math.round(startDistanceMeters)}`,
      startDistanceMeters,
      endDistanceMeters,
      lengthMeters,
      startElevationMeters: Math.round(elevationAt(profile, startDistanceMeters)),
      endElevationMeters: Math.round(elevationAt(profile, endDistanceMeters)),
      gainMeters: Math.round(gainMeters),
      averageGradePercent: round1(averageGradePercent),
      maxGradePercent: round1(maxGradePercent),
      band: gradeBand(averageGradePercent),
      segments,
    })
  }

  return {
    climbs,
    totalClimbGainMeters: climbs.reduce((sum, climb) => sum + climb.gainMeters, 0),
    profileResolution: 'good',
  }
}
