# Astra’s route and distances

Press L to open the flight plan. Choose Flight legs to start at any departure. Press D to toggle the readings and chart or C to toggle chapter captions independently.

## From the Moon to the Sun

In the ephemeris snapshot at **00:00 TDB on December 13, 2026**, Earth and the Moon are about 405,199 km apart, measured center to center. The Moon and the Sun are about 146,992,652 km apart. That is about 363 times as far. Light takes about 1.35 seconds and 8 minutes 10 seconds respectively to cover those distances. Both distances vary with the date.

At 02:13, Astra accelerates away from the Moon. The Moon shrinks and Earth recedes toward the edge of the frame. At first the Sun subtends a tiny angle. Halfway along the leg, the Sun is still about 73.5 million km away. Its surface texture and prominences fill the view only on the final approach.

## Reading the chart

- The lower left shows the three-dimensional distance between the centers of the endpoints at the reference instant. Light time divides that distance by the speed of light in vacuum. The display rounds distances. Accuracy depends on the ephemeris model and date. The final two legs use an illustrative boundary, so both distances are approximate.
- Range is the distance from Astra’s simulated position to the target’s center. The probe starts near a body and ends each leg at a flyby distance. The range stays above zero. On approach to the heliopause the player shows distance from the Sun in astronomical units. One AU equals 149,597,870.7 km.
- A white dot marks the departure point, an open gold circle the destination and a glowing gold dot Astra. The solid line traces the completed path. The dashed line shows the way ahead. Each chart has its own scale. Interplanetary legs project onto the J2000 ecliptic. Local legs use the relevant moon’s orbital plane. Projection can shorten the apparent distances. On approach to the heliopause the chart shows the plane through the Sun and outbound route.
- At 11:36 the chart recedes. The only readout shows the heliopause about 120 AU from the Sun. This is the boundary’s radius. Astra continues outward and the viewer learns the destination at 11:56. The table includes that final leg.
- The guide orbits use the reference positions and velocities. For a moon on an interplanetary leg, the map traces its host planet’s path. The closing shot retains the same directions and orbital planes. The renderer compresses the radius of each orbit separately and enlarges the planets to keep them visible.

## The 20 flight legs

Start and end times match the whole seconds shown in the player. Distances use a single snapshot of both endpoints. The heliopause in the final two rows is an illustrative position. Light times are one way.

| Time | Leg | Distance (km) | Light time (s) |
| --- | --- | ---: | ---: |
| 01:50 – 02:02 | Earth → Moon | 405,199 | 1.35 |
| 02:13 – 02:38 | Moon → Sun | 146,992,652 | 490.31 |
| 02:51 – 03:09 | Sun → Mercury | 67,165,154 | 224.04 |
| 03:16 – 03:35 | Mercury → Venus | 148,771,619 | 496.25 |
| 03:44 – 04:03 | Venus → Mars | 139,354,420 | 464.84 |
| 04:14 – 04:54 | Mars → Vesta | 432,988,591 | 1444.29 |
| 05:02 – 05:21 | Vesta → Ceres | 424,178,298 | 1414.91 |
| 05:29 – 05:50 | Ceres → Jupiter | 534,311,909 | 1782.27 |
| 06:05 – 06:17 | Jupiter → Io | 423,304 | 1.41 |
| 06:24 – 06:36 | Io → Europa | 882,910 | 2.95 |
| 06:46 – 07:10 | Europa → Saturn | 1,965,050,776 | 6554.70 |
| 07:28 – 07:42 | Saturn → Titan | 1,238,384 | 4.13 |
| 07:50 – 08:03 | Titan → Enceladus | 1,432,305 | 4.78 |
| 08:11 – 08:36 | Enceladus → Neptune | 3,093,826,775 | 10319.90 |
| 08:48 – 08:59 | Neptune → Triton | 354,759 | 1.18 |
| 09:06 – 09:31 | Triton → Uranus | 3,948,574,129 | 13171.03 |
| 09:42 – 10:09 | Uranus → Pluto | 7,202,054,338 | 24023.47 |
| 10:21 – 10:45 | Pluto → Arrokoth | 1,512,206,574 | 5044.18 |
| 10:54 – 11:31 | Arrokoth → Heliopause | ≈ 14,046,519,461 | ≈ 46854.15 |
| 11:36 – 11:58 | Heliopause → Voyager 1 | ≈ 8,166,578,341 | ≈ 27240.77 |

## The encounter beyond the heliopause

[Voyager 1](https://science.nasa.gov/mission/voyager/voyager-1/) crossed the heliopause on August 25, 2012. This project uses the JPL trajectory forecast `vgr1.x2100.bsp` with target ID −31. At the reference instant Voyager 1 is about 172.63 AU from the Sun, traveling at 16.92 km/s relative to the Sun. A signal would take about 24 hours 2 minutes to reach Earth.

The route meets the boundary where the line from Arrokoth to Voyager 1 intersects a sphere of radius 120 AU around the Sun. Distance from the Sun keeps increasing through the crossing. The encounter with Astra is fictional. The final approach uses a simulated range to set the field of view. At 11:58 the probes are still 32 m apart. The camera then moves to the side of Voyager 1 for a close look at the record while Astra stays farther away.

## How the journey compresses time

All bodies remain in their reference positions throughout the journey. The amount of time compression varies by shot. Screen time does not scale directly with distance. The path omits gravity, maneuvers, thrust and motion of the targets during flight. The apparent speed cannot predict real transit times.

## Looking back

From 12:43 to 13:05, the camera turns toward the Sun, moves into the group of planets and pulls back beyond all eight orbits. Each planet and its entire orbit share one scale factor, preserving their direction from the Sun, orbital plane and eccentricity. The directions of moons from their planets also come from the ephemeris. The perspective changes as the camera moves.

The renderer scales orbital spacing, moon distances and body sizes separately. Spin axes and starting longitudes serve the composition. Each second shows about 12 minutes of planetary rotation. Shadow positions use the relative sizes and locations in the scene. Triton and its shadow appear at this altered scale, so they cannot establish whether a real occultation took place on that date.

In long-range cruise, the apparent angle follows the radius and distance to the camera. A faint point of light represents subpixel targets. Orbit entry, close-ups, departure and narrow portrait views use cinematic framing. Positions, lighting, shadows and observation dates of surface maps span different instants.

Most legs interpolate along the straight line between endpoints. The line from Titan to Enceladus enters the radial span of Saturn’s main rings. The simulated route curves outward to keep at least about 206,835 km from Saturn’s center. The table gives the direct distance. The asteroid belt chapter begins at the outward crossing of 2.1 AU. Distant rocks appear earlier, then nearby rocks pass on both sides. The project exaggerates their angular sizes and density to show parallax. The heliopause changes with direction and solar activity. The boundary draws on [NASA’s Voyager mission data](https://science.nasa.gov/mission/voyager/fact-sheet/).

## Data and reproducibility

The SPICE files below come from NASA/JPL NAIF. The frame is heliocentric ECLIPJ2000, with barycentric dynamical time (TDB), positions in km and velocities in km/s. The states use geometric positions without light-time or stellar aberration corrections.

| Data | Files |
| --- | --- |
| [Planets and Moon](https://naif.jpl.nasa.gov/pub/naif/generic_kernels/spk/planets/) | `de440s.bsp` |
| [Voyager 1 trajectory](https://naif.jpl.nasa.gov/pub/naif/VOYAGER/kernels/spk/) | `vgr1.x2100.bsp` |
| [Planet centers and moons](https://naif.jpl.nasa.gov/pub/naif/generic_kernels/spk/satellites/) | `mar099s.bsp`, `jup365.bsp`, `sat441.bsp`, `ura111xl-799.bsp`, `nep097.bsp`, `plu060.bsp` |
| [Vesta and Ceres](https://naif.jpl.nasa.gov/pub/naif/generic_kernels/spk/asteroids/) | `codes_300ast_20100725.tf` and `codes_300ast_20100725.bsp` |
| [New Horizons ephemeris for Arrokoth](https://naif.jpl.nasa.gov/pub/naif/pds/data/nh-j_p_ss-spice-6-v1.0/nhsp_1000/data/spk/) | `nh_2014_mu69_od147.bsp` |
| [JPL astrodynamic parameters](https://ssd.jpl.nasa.gov/astro_par.html) | Speed of light, astronomical unit and approximate two-body gravitational parameters |

A normal offline build uses [epoch.ts](../src/epoch.ts). To recompute the states, place the files in `.work/sources/` at the project root and run [epoch.py](../scripts/assets/epoch.py) with Python and spiceypy. See [voyage.ts](../src/voyage.ts) for the route and timing, [cruise.ts](../src/cruise.ts) for apparent angles and [charts.ts](../src/charts.ts) for chart projections.
