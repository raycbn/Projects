import { describe, expect, it } from 'vitest'
import { parseGpx } from '@/lib/gpx'

const activityTcx = `<?xml version="1.0" encoding="UTF-8"?>
<TrainingCenterDatabase xmlns="http://www.garmin.com/xmlschemas/TrainingCenterDatabase/v2">
  <Activities>
    <Activity Sport="Biking">
      <Id>2026-12-01T09:00:00Z</Id>
      <Lap StartTime="2026-12-01T09:00:00Z">
        <Track>
          <Trackpoint><Time>2026-12-01T09:00:00Z</Time><Position><LatitudeDegrees>40.4168</LatitudeDegrees><LongitudeDegrees>-3.7038</LongitudeDegrees></Position><AltitudeMeters>650</AltitudeMeters></Trackpoint>
          <Trackpoint><Time>2026-12-01T09:00:05Z</Time><HeartRateBpm><Value>120</Value></HeartRateBpm></Trackpoint>
          <Trackpoint><Time>2026-12-01T09:01:00Z</Time><Position><LatitudeDegrees>40.42</LatitudeDegrees><LongitudeDegrees>-3.71</LongitudeDegrees></Position><AltitudeMeters>700</AltitudeMeters></Trackpoint>
          <Trackpoint><Time>2026-12-01T09:02:00Z</Time><Position><LatitudeDegrees>40.43</LatitudeDegrees><LongitudeDegrees>-3.72</LongitudeDegrees></Position></Trackpoint>
        </Track>
      </Lap>
      <Notes>Salida de prueba</Notes>
    </Activity>
  </Activities>
</TrainingCenterDatabase>`

const courseTcx = `<?xml version="1.0" encoding="UTF-8"?>
<TrainingCenterDatabase xmlns="http://www.garmin.com/xmlschemas/TrainingCenterDatabase/v2">
  <Courses>
    <Course>
      <Name>Navacerrada</Name>
      <Track>
        <Trackpoint><Position><LatitudeDegrees>40.72</LatitudeDegrees><LongitudeDegrees>-4.01</LongitudeDegrees></Position><AltitudeMeters>1150</AltitudeMeters></Trackpoint>
        <Trackpoint><Position><LatitudeDegrees>40.78</LatitudeDegrees><LongitudeDegrees>-4.01</LongitudeDegrees></Position><AltitudeMeters>1858</AltitudeMeters></Trackpoint>
      </Track>
    </Course>
  </Courses>
</TrainingCenterDatabase>`

describe('TCX (A06)', () => {
  it('importa una actividad TCX saltando puntos sin posición', () => {
    const imported = parseGpx(activityTcx)
    expect(imported.points).toHaveLength(3)
    expect(imported.points[0]).toMatchObject({ lat: 40.4168, lng: -3.7038, elevationMeters: 650, time: '2026-12-01T09:00:00Z' })
    expect(imported.points[2].elevationMeters).toBeUndefined()
    expect(imported.geometry.coordinates[1]).toEqual([-3.71, 40.42])
    expect(imported.description).toBe('Salida de prueba')
    expect(imported.distanceMeters).toBeGreaterThan(1000)
  })

  it('usa el nombre del curso TCX', () => {
    const imported = parseGpx(courseTcx)
    expect(imported.name).toBe('Navacerrada')
    expect(imported.points).toHaveLength(2)
  })

  it('rechaza un TCX sin posiciones suficientes', () => {
    const empty = activityTcx.replace(/<Position>.*?<\/Position>/g, '')
    expect(() => parseGpx(empty)).toThrow()
  })
})
