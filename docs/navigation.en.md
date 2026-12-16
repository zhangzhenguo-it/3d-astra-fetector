# Astra’s route and distances

Press L to open the flight plan. Choose Flight legs to start at any departure. Press D to toggle the readings and chart or C to toggle chapter captions independently.

## Skip long crossings

The switch in the upper right is off by default. When it is off, the player pauses once at departure for Alpha Centauri. Choose **Yes, turn on** or press Enter to jump to 50 AU from Proxima. Choose **No, play in full** to continue the whole crossing. Esc also continues in full. The browser remembers the setting across visits to the same page when local storage is available.

With the switch on, the player seeks to the approach as soon as the departure chapter begins. Turning it on mid-flight makes the same jump if the approach is still ahead. A paused player stays paused. Chapters and the progress bar keep their original timestamps.

| Destination | Departure | Resume at | Range |
| --- | ---: | ---: | ---: |
| Alpha Centauri · Proxima | 13:05 | 13:20.69 | 50 AU |
| Barnard’s Star | 17:40 | 17:59.53 | 50 AU |
| Sirius A | 22:14 | 22:39.33 | 50 AU |
| Arcturus | 25:44 | 26:26.19 | 50 AU |
| Betelgeuse | 27:47.5 | 28:53.35 | 50 AU |
| Cygnus X-1 | 33:00.5 | 34:20.04 | 50 AU |
| Cassiopeia A | 39:30 | 40:58.26 | 120 ly |
| Crab Pulsar | 48:02 | 49:22.44 | 100 ly |
| Eagle Nebula | 57:52 | 60:06 | 50 AU from the near-side survey point |
| WR 104 · Pinwheel Nebula | 68:46 | 69:34 | 2 ly from the close pair’s center of mass |
| Arches Cluster | 81:52 | 84:24 | 50 AU from the near-side survey point |
| Galactic center | 96:20 | 96:50.25 | 30 ly from the first gap in the clouds |

The [entry times](../src/approach.ts) come from the same range curve as the chart and readout. Each classic flight starts at the corresponding point in the table. At 120 light-years from Cassiopeia A the whole remnant and the light echo still lie ahead. At 100 light-years from the Crab Pulsar the entire nebula comes into view before the probe enters the cage of filaments and the pulsar wind. All legs of one light-year or less play in full, including the last 0.82 light-years from the inner web of Cassiopeia A to its neutron star.

## Skipping a single flight

If a flight to a new target takes **more than 10 seconds** from departure to arrival, a prompt below the upper-right toolbar names the destination and counts down to arrival. The countdown follows the video timeline, so it stops on pause and runs twice as fast at 2×. Camera moves within a nebula, close-ups and views back at the same object do not trigger another prompt.

Choose **Yes** to jump to the approach for this leg. The player keeps your speed, pause state and long-crossing setting. Choose **No** to dismiss the prompt for this leg. If you do nothing, the flight continues and the prompt disappears at the approach point. The twelve automatic jumps above suppress the prompt. With the switch off, a single jump uses the same entry time listed in the table.

On shorter trips, the player uses a range of 50, 3 or 1 AU when that marker skips at least a quarter of the initial distance. Otherwise it keeps the last tenth of the distance to the flyby point. On the flight from Earth to the Moon, for instance, “Skip the flight to the Moon?” appears at 01:50.10 and **Yes** takes you to 01:59.71. The player calculates the exact timestamp from the route, leaving every shot available on the full timeline.

The launch has its own prompt at **00:15**. Choose **Yes** to watch **Deployment** from the first release action at **01:16**.

Press Enter to choose **Yes** when a launch or flight prompt appears. The prompt also appears below the padlock when the controls are locked. Both buttons and Enter leave the controls locked.

## From the Moon to the Sun

In the ephemeris snapshot at **00:00 TDB on December 13, 2026**, Earth and the Moon are about 405,199 km apart, measured center to center. The Moon and the Sun are about 146,992,652 km apart. That is about 363 times as far. Light takes about 1.35 seconds and 8 minutes 10 seconds respectively to cover those distances. Both distances vary with the date.

At 02:13, Astra accelerates away from the Moon. The Moon shrinks and Earth recedes toward the edge of the frame. At first the Sun subtends a tiny angle. Halfway along the leg, the Sun is still about 73.5 million km away. Its surface texture and prominences fill the view only on the final approach.

## Reading the chart

- The lower left shows the three-dimensional distance between the centers of the endpoints at the reference instant. Light time divides that distance by the speed of light in vacuum. The display rounds distances. Accuracy depends on the ephemeris model and date. The final two Solar System legs use an illustrative boundary, so both distances are approximate.
- Range is the distance from Astra’s simulated position to the target’s center. The probe starts near a body and ends each leg at a flyby distance. The range stays above zero. On approach to the heliopause the player shows distance from the Sun in astronomical units. One AU equals 149,597,870.7 km.
- A white dot marks the departure point, an open gold circle the destination and a glowing gold dot Astra. The solid line traces the completed path. The dashed line shows the way ahead. Each chart has its own scale. Interplanetary legs project onto the J2000 ecliptic. Local legs use the relevant moon’s orbital plane. Projection can shorten the apparent distances. On approach to the heliopause the chart shows the plane through the Sun and outbound route.
- At 11:36 the chart recedes. The only readout shows the heliopause about 120 AU from the Sun. This is the boundary’s radius. Astra continues outward and the viewer learns the destination at 11:56. The table includes that leg.
- The guide orbits use the reference positions and velocities. For a moon on an interplanetary leg, the map traces its host planet’s path. The look back at the Solar System retains the same directions and orbital planes. The renderer compresses the radius of each orbit separately and enlarges the planets to keep them visible.

## The 20 Solar System legs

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

The route holds Solar System bodies at their reference positions. The amount of time compression varies by shot. Screen time does not scale directly with distance. The path omits gravity, maneuvers, thrust and motion of the targets during flight. The apparent speed cannot predict real transit times.

## Looking back

From 12:43 to 13:05, the camera turns toward the Sun, moves into the group of planets and pulls back beyond all eight orbits. Each planet and its entire orbit share one scale factor, preserving their direction from the Sun, orbital plane and eccentricity. The directions of moons from their planets also come from the ephemeris. The perspective changes as the camera moves.

The renderer scales orbital spacing, moon distances and body sizes separately. Spin axes and starting longitudes serve the composition. Each second shows about 12 minutes of planetary rotation. Shadow positions use the relative sizes and locations in the scene. Triton and its shadow appear at this altered scale, so they cannot establish whether a real occultation took place on that date.

In long-range cruise, the apparent angle follows the radius and distance to the camera. A faint point of light represents subpixel targets. Orbit entry, close-ups, departure and narrow portrait views use cinematic framing. Positions, lighting, shadows and observation dates of surface maps span different instants.

Most legs interpolate along the straight line between endpoints. The line from Titan to Enceladus enters the radial span of Saturn’s main rings. The simulated route curves outward to keep at least about 206,835 km from Saturn’s center. The table gives the direct distance. The asteroid belt chapter begins at the outward crossing of 2.1 AU. Distant rocks appear earlier, then nearby rocks pass on both sides. The project exaggerates their angular sizes and density to show parallax. The heliopause changes with direction and solar activity. The boundary draws on [NASA’s Voyager mission data](https://science.nasa.gov/mission/voyager/fact-sheet/).

## From the Solar System to Alpha Centauri

Astra turns toward Alpha Centauri at 13:05 and reaches Proxima 20 seconds later. The interstellar leg begins at 13:10.75, when the chart switches to stellar distances and orbital solutions. A single position parameter drives the moving gold dot, the range and the apparent diameter on approach. The units change from light-years to AU to kilometers. One light-year covers the distance light travels in 365.25 days.

On the way to Proxima, the camera passes the solar arrays and falls behind until Astra is a sliver of light against the Milky Way. The camera holds this wide view from 13:15.25 to 13:19.25. As the probe covers distance, nearby stars shift more than distant ones against the Galactic background. The background stars have simulated positions and distances. The widening angle between Proxima and the binary comes from the distances between the Sun, Proxima and the binary’s center of mass.

| Time | Leg | Reference separation | One-way light time |
| --- | --- | ---: | ---: |
| 13:10.75 – 13:25 | Sun → Proxima Centauri | About 4.24 ly | 4.24 years |
| 13:54 – 14:10 | Proxima → Proxima d | About 4.31 million km | 14.4 s |
| 14:32 – 14:48 | Proxima d → Proxima b | Model distance of 5.12 million km | 17.1 s |
| 15:14 – 15:54 | Proxima b → Alpha Centauri A | About 12,200 AU | 70.5 days |
| 16:18 – 16:38 | Alpha Centauri A → B | About 18.13 AU | 2 h 31 min |

- The [NIRPS study](https://arxiv.org/abs/2507.21751) places Proxima at about 1.3012 parsecs. Planets d and b have semimajor axes of about 0.02881 AU and 0.04848 AU. The chart illustrates two circular orbits in one plane, assuming the planets lie 44° apart as seen from their star. The distance between the planets applies only to this illustration.
- [Akeson et al.](https://arxiv.org/abs/2104.10086) supply the orbital elements and parallax. Solving Kepler’s equation with the elements in Table 8 at the Solar System reference date gives about 18.13 AU between A and B. The outer orbit in Table 10 gives a distance of about 12,200 AU. The flight to A uses Proxima’s separation from the binary barycenter as an approximation, neglecting the small offsets at each end.
- At 17:02, the camera reveals the ellipses around the binary’s common center of mass. A and B are about 670 times closer together than Proxima is to the pair. The wide shot scales the inner orbit, outer separation and stars independently and shows the orbital motion in time-lapse. Clouds, ice and rocks on the planets are artistic interpretations.

See [centauri.ts](../src/centauri.ts) for the measurements and flight legs, [stellarChart.ts](../src/stellarChart.ts) for local charts and [trinity.ts](../src/trinity.ts) for the wide shot. At 17:40 Astra heads back into interstellar space.

## From Alpha Centauri to Barnard’s Star

Astra leaves the triple at 17:40 and reaches Barnard’s Star 24 seconds later. The charted crossing begins at 17:46.5. The camera falls behind as the spacecraft dwindles to a point of light and holds a wide view from 17:52.5 to 17:57.5. Dust rushes past while nearby stars show more parallax than the distant Milky Way. Only late in the approach does the point ahead resolve into a red disk with starspots and prominences.

| Playback time | Leg | Center-to-center distance | Light time |
| --- | --- | ---: | ---: |
| 17:46.5 – 18:04 | Alpha Centauri AB barycenter → Barnard’s Star | About 6.47 ly | 6.47 years |
| 18:35 – 18:54 | Barnard’s Star → d | About 2.81 million km | 9.38 s |
| 19:21 – 19:39 | d → b | Model distance of 3.26 million km | 10.9 s |
| 20:06 – 20:26 | b → c | Model distance of 4.19 million km | 14.0 s |
| 20:54 – 21:14 | c → e | Model distance of 5.90 million km | 19.7 s |

Barnard’s Star lies about 5.96 light-years from the Sun. The crossing uses the AB barycenter in [Akeson et al., Tables 8 and 9](https://arxiv.org/pdf/2104.10086#page=16) and GJ 699 in [González Hernández et al., Table 2](https://arxiv.org/pdf/2410.00569#page=5). The calculation propagates the AB direction to J2016 with its proper motion, converts both parallaxes to distances from the Sun and takes the separation of the two positions in three dimensions. It holds both distances fixed and neglects stellar motion during the trip. Light time provides a sense of scale. Playback compresses travel time.

The four semimajor axes come from [Basant et al., Table 3](https://arxiv.org/html/2503.08095v1). The chart and the flybys share a circular model in one plane. The illustrative starting angles are 22°, 84°, 151° and 223°. Each transfer follows the chord between two fixed positions. The camera turns from the receding body to the next target as its angular size grows. At 21:43 the camera pulls away from e, enlarges the bodies and starts the time lapse. By 22:14, e has completed one orbit and d about 2.88.

## From Barnard’s Star to Sirius

Astra leaves the four planets behind at 22:14. The charted crossing begins at 22:21. From 22:30 to 22:36.5 the camera lingers far behind the spacecraft. Dust races past while nearby stars shift slowly against the distant sky. As Sirius approaches, the camera catches up with the probe.

| Film time | Leg | Center-to-center distance | Light time |
| --- | --- | ---: | ---: |
| 22:21 – 22:44 | Barnard’s Star → Sirius A | About 14.42 ly | 14.42 years |
| 23:26 – 24:14 | Sirius A → Sirius B | About 29.52 AU or 4.415 billion km | 4 h 5 min |

Sirius lies about 8.61 light-years from the Sun. It appears roughly 163° from Barnard’s Star in our sky, making the trip from Barnard’s Star much longer. The calculation keeps the coordinates of Barnard’s Star from the previous leg. It propagates the [J2000 direction of Sirius using its proper motion](https://www.star-facts.com/sirius/) to J2016 and uses the [parallax of 0.3789 arcseconds adopted by Bond et al.](https://arxiv.org/pdf/1703.10625) to estimate its distance. The length of the difference between the two position vectors gives the crossing distance. The model holds catalog distances fixed and makes no prediction of future stellar positions.

The separation changes over the orbit. The [orbital solution of Bond et al., Tables 4–6](https://arxiv.org/pdf/1703.10625), gives a relative semimajor axis of about 19.78 AU, eccentricity of 0.59142 and period of 50.1284 years. The model solves Kepler’s equation for 13 December 2026 and orients the orbit using the inclination, position angle of the node and argument of periastron. The chart looks down on two ellipses scaled by the mass ratio about a common center of mass. The stellar discs, gold position marker and range all use the same three-dimensional solution. Between the stars the camera has to turn to face the companion.

At 25:11 the telescope looks back from a fictional vantage point beyond the white dwarf, close to the line through both stars. The model uses a [thin gravitational lens](https://science.nasa.gov/mission/hubble/science/science-behind-the-discoveries/hubble-gravitational-lenses/) and accounts for [the finite source and occultation by the white dwarf](https://arxiv.org/abs/2410.04550). It traces each ray back to the photosphere of A. At closest alignment the camera is about 0.19 AU from B. This path illustrates light bending from a viewpoint unavailable on Earth.

## Solar System data and reproducibility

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

## From Sirius to Arcturus

Astra continues on its outgoing arc after the telescopic view of Sirius. At 25:55.5, the probe is 6,000 AU beyond the white dwarf. The camera turns for 11.5 seconds, then holds a wide view for 11 seconds, from 26:07 to 26:18. Nearby stars show parallax against a nearly fixed distant field. The flyby begins at 26:31.5. The clock compresses travel time. The chart, remaining range and angular diameter use the same trajectory.

[Hipparcos astrometry for Arcturus](https://simbad.cds.unistra.fr/simbad/sim-basic?Ident=HIP69673) gives a parallax of 88.83 ± 0.54 mas and a solar distance of about 36.72 light-years. Proper motions of −1,093.39 and −2,000.06 mas/yr carry the J2000 coordinates to the common J2016 epoch. The angle at the Sun is about 116.26°, giving a spatial separation of 41.25 light-years from Sirius. The chart shows the plane of the three stars with ticks every five light-years. Two decimal places keep the model consistent. The distance uncertainty is about 0.2 light-years.

## From Arcturus to Betelgeuse

Astra leaves Arcturus at 27:47.5 and turns toward Orion at 28:00.5. The camera pulls back until the probe is a glint and holds the wide shot for 18.5 seconds, from 28:15.5 to 28:34. As the camera catches up, a red point grows into a disk. The probe passes 50 AU from the star’s center at 28:53.35. The 73-second crossing ends at 29:00.5.

Distance estimates for Betelgeuse vary. The route uses [NASA’s rounded distance of 700 light-years](https://science.nasa.gov/universe/what-is-betelgeuse-inside-the-strange-volatile-star/). We propagate the [SIMBAD J2000 direction](https://simbad.harvard.edu/simbad/sim-basic?Ident=Betelgeuse) to J2016 using [Harper et al.’s proper motion](https://doi.org/10.3847/1538-3881/aa6ff9). The separation from Arcturus is about 719 light-years. The chart uses 100-light-year intervals. During the four-minute survey the camera reaches Earth’s line of sight at 32:07.5 for comparison with [observations of the Great Dimming](./observations.en.md#betelgeuse).

## From Betelgeuse to Cygnus X-1

Astra leaves Betelgeuse at 33:00.5 and starts turning at 33:13.5. From 33:35.5 to 34:00.5 the probe recedes to a glint. Nearby stars drift while the Milky Way stays nearly still. The probe is 50 AU from the binary’s center of mass at 34:20.04. The survey begins at 34:30. The 89.5-second crossing includes departure, the turn, a 25-second wide shot and the final approach.

This itinerary places Cygnus X-1 **6,432 light-years from the Sun**. The model propagates the [SIMBAD direction](https://simbad.harvard.edu/simbad/sim-id?Ident=Cygnus+X-1) to J2016 with [Reid et al.’s proper motion](https://iopscience.iop.org/article/10.1088/0004-637X/742/2/83). Subtracting the position of Betelgeuse gives a separation of about **6,889 light-years**. Ticks mark 1,000 light-years. The [2021 VLBI study](https://www.astronomie.nl/upload/files/2021/Miller-Jones-Science2021.pdf) reports a different solar distance of 2.22 kpc, about 7,240 light-years. The chart and light travel times use the adopted itinerary.

## From HDE 226868 to the black hole

Kepler’s third law gives a center-to-center separation of about 36.5 million km and a light time of 122 seconds for the modeled circular orbit. At 36:22 Astra leaves the focused stellar wind for the last 39 seconds of the approach. The chart rotates around the line joining the two centers to keep Astra and both centers in the same plane. The gold marker follows the curved path. Range is measured to the black hole’s center. The inner disk survey begins at 37:01.

## From Cygnus X-1 to Cassiopeia A

Astra leaves Cygnus X-1 at 39:30. The chart leg starts at 39:45 and the survey at 41:02. The 92 seconds include the turn, the approach and a distant view lasting 26 seconds from 40:05 to 40:31. The chart has marks every 1,000 light-years. At first the probe retains a component of velocity across the new course. The marker shows progress toward the destination. Range is the three-dimensional distance to it.

The [neutron star’s identifier](https://www.chandra.harvard.edu/photo/2009/cassio/index.html) gives an approximate right ascension of 23h 23m 27.9s and declination of +58°48′42″. We adopt 11,000 light-years from Earth and keep Cygnus X-1 at 6,432 light-years from the Sun. The length of the difference between their position vectors is about **7,425 light-years**, rounded to 7,400 in the captions. Earth’s displacement from the Sun and small proper motions are negligible at this precision. The route uses present-day directions and distances without predicting the sky thousands of years from now.

The sight line from Cygnus X-1 differs from Earth’s by about 34°. The camera rounds the shell toward its Earth-facing side. At 41:42 a long lens picks out a [light echo](https://science.nasa.gov/asset/webb/cassiopeia-a-close-ups-nircam-image/) about 170 light-years behind the remnant. The probe stays outside the shell. It approaches the shock at 42:12, the ejecta at 42:52 and the interior web at 43:37.

## From the inner web to the neutron star

The final 45-second approach begins at 44:13 at an illustrative point in the web 0.82 light-years from the star. The chart scale bar spans 10,000 AU. The marker’s distance from the star matches the range readout. Logarithmic interpolation carries the camera continuously across ten orders of magnitude. At 44:58 the survey begins. At 45:37 the camera skims the limb, then pulls back for a full view of the disk at 46:19.

At 47:07 the probe flies back out through the same structures, now seen from the other side.

## From Cassiopeia A to the Crab Pulsar

Astra leaves Cassiopeia A at 48:02. The chart leg begins at 48:18. From 48:38 to 49:10 the camera hangs back as the probe dwindles to a speck, then catches up to follow it through the nebula. The stellar disc comes into focus last. The survey begins at 50:10, a total of 128 seconds after departure.

The [third Fermi LAT pulsar catalog](https://fermi.gsfc.nasa.gov/ssc/data/access/lat/3rd_PSR_catalog/3PC_HTML/J0534%2B2200.html) gives a J2000 right ascension of 05h 34m 31.94s and a declination of +22°00′52.1″. We use the approximate distance of 6,500 light-years in [Hubble’s guide to M1](https://science.nasa.gov/mission/hubble/science/explore-the-night-sky/hubble-messier-catalog/messier-1/). The two neutron stars are 72.69° apart on our sky. At an adopted distance of 11,000 light-years for Cassiopeia A this puts them about **10,987 light-years** apart in space. The chart marks every 1,000 light-years. The captions round the separation to 11,000 light-years to reflect the uncertainty in both distances.

At 49:22.44 the camera is 100 light-years from the center of the pulsar, with about 48 seconds left in the approach. The camera, chart and range display share a logarithmic distance curve. This preserves precision over the last few hundred kilometers by avoiding subtraction of two positions thousands of light-years from the Sun.

The camera passes a magnetic pole, then follows the wind out from kilometer scales to the equatorial shock at 53:29 and the polar jets at 54:54. At 57:04 the view swings toward the side facing Earth. At 57:52 Astra turns toward the Eagle Nebula. Time is compressed. The fictional trajectory neglects tidal forces, intense radiation and the requirements of a real orbit.

## From the Crab Pulsar to the Eagle Nebula

With skipping off, the turn starts at 57:52. The chart opens at 58:08. A 37-second distant view from 58:31 to 59:08 leaves the probe visible as a glint against the moving foreground stars. The survey starts at 60:16, 144 seconds after departure. The [clock](../src/stellarClock.ts) compresses cruise and preserves the camera speed at both ends. Automatic skipping and the **Pillars of Creation** shortcut enter at 60:06, keeping the wide view, local passes and departure.

We use the center of the [Hubble WFC3 field](https://esahubble.org/images/heic1501a/) at RA 18ʰ18ᵐ52.72ˢ, Dec −13°50′21.97″ and an [adopted distance of 6,500 light-years](https://science.nasa.gov/missions/hubble/embryonic-stars-emerge-from-interstellar-eggs/). Scale each of the two unit sightlines by its adopted distance from the Solar System, then take the length of their difference. This gives 12,912 light-years to the Pillars, rounded to about 12,900 for the observation. The inset marks the Sun in the common plane of the two sightlines. Each tick represents 1,000 light-years. See [astrometry.ts](../src/astrometry.ts).

Glowing gas has no sharp edge. Given the nebula’s [approximate 70 by 55 light-year span](https://science.nasa.gov/mission/hubble/science/explore-the-night-sky/hubble-messier-catalog/messier-16/), the survey point lies 35 light-years short of the Pillars along the line of approach. The chart uses the 12,877 light-years to this point for the leg length and light time. At the 50 AU entry the Pillars are still roughly 35 light-years away, leaving room to see the nebula before flying into it.

The three peaks face the camera at 61:21. The side pass starts at 61:58. Astra follows the ionization front past the spires and turns to near-infrared at 63:45. Inside the central cloud the local origin moves to the protostar and distances switch to AU to retain fine detail. At 65:36, the camera follows the accretion disk out to a view of many forming stars. It arcs across the filaments, keeping the first disk in sight. At 66:08, Astra climbs out of the central pillar toward the left pillar. The outflow at 66:46 belongs to a different object high on the left. The camera follows one knot to the shock at about 67:42. The look back starts at 68:00. At 68:46 Astra turns toward Sagittarius. See [camera paths](../src/eagleView.ts).

## From the Pillars of Creation to WR 104

From Earth the [Pillars](https://esawebb.org/images/pillarsofcreation_composite/) and [WR 104](https://www.astro.uliege.be/~debecker/pacwb/wr104.html) lie about 10.56° apart. The J2000 position of WR 104 is RA 18ʰ02ᵐ04.1ˢ, Dec −23°37′42″. [Section 4.1 of the SPHERE study](https://arxiv.org/pdf/1806.08525#page=9) gives an expansion distance of 2.58 ± 0.12 kpc for an assumed speed of 1,220 km/s. Using the central value of about 8,415 light-years and the adopted 6,500 light-years to the Pillars gives a [straight-line separation](../src/astrometry.ts) of about 2,350 light-years. This estimate depends on both distances.

The 86-second crossing begins at 68:46 as the camera follows Astra away from M16. At 69:00 the chart opens with marks every 1,000 light-years. From 69:08 to 69:28 the probe is a glint against the moving foreground stars. The pair ahead still looks like a single point. The survey begins at 70:12, 15 AU from the binary’s center of mass.

Automatic skipping, the single-flight shortcut and the classic entry all start at **69:34**, **2 light-years** from the close pair’s center of mass. Over the next 38 seconds, Astra flies in from outside the dust plume and the single point of light resolves into two stars.

The [camera](../src/wr104View.ts) pulls back from the pair and looks down on the spiral at 71:00. At 72:34 we see the shells overlap in profile. The camera holds a steady horizon as it approaches the binary, reaching it at 73:56. At 77:52 we follow gas flowing away from the shock, then measure how far the dust travels in one orbit from 78:52 to 80:04. Astra looks back at WR 104 at 80:50 and turns toward the Arches Cluster at 81:52.

## From WR 104 to the Arches Cluster

Both lie in Sagittarius. The [Hubble NICMOS field](https://science.nasa.gov/asset/hubble/arches-cluster/) is centered on J2000 RA 17ʰ45ᵐ50.5ˢ, Dec −28°49′28″, about 6.342° from WR 104. We use the [WR 104 expansion distance](https://arxiv.org/pdf/1806.08525#page=9) of 2.58 kpc and [Hubble’s distance](https://science.nasa.gov/missions/hubble/hubble-peers-into-the-most-crowded-place-in-the-milky-way/) of 25,000 light-years to the cluster. The [route model](../src/astrometry.ts) scales each direction by its distance and measures the length of the difference vector. The result is 16,663 light-years, or about 16,700 given the uncertainties. Adopting the [26,000 light-years used by Chandra](https://chandra.harvard.edu/photo/2001/arches/) instead gives 17,661 light-years, about 17,700.

The cluster has no sharp outer wall. A [Hubble proper-motion survey](https://arxiv.org/abs/1509.04716) traced it to a radius of about 3 pc. We place a survey marker 10 light-years short of the center on our inbound heading, about 16,653 light-years from WR 104. The chart, readout, single skip, automatic skip and classic entry all use this point. As at the Eagle Nebula, arrival is within 1 AU of the marker.

Astra leaves WR 104 at 81:52 and completes its turn at 82:10. From 82:33 to 83:16, a wide shot shows passing dust and the parallax of nearby stars. At 84:24 the marker is 50 AU ahead. Observations start at 84:34, 162 seconds after departure. The [camera](../src/archesView.ts) moves through the cluster in light-years, switches to AU near F2 and returns to light-years as it leaves the wind collision to survey hot gas and molecular clouds. The final look back starts at 95:18. At 96:20 the camera begins to turn toward the Galactic center.

## From the Arches Cluster to the Galactic center

The Arches already lies inside the Central Molecular Zone. The flight begins at the lookout beyond the cluster and heads toward a gap in the clouds. At a [Galactic center distance](https://arxiv.org/abs/2112.07478) of 8,277 parsecs, the [angular separation](../src/astrometry.ts) corresponds to about 88 light-years in projection. The depth along the line of sight remains uncertain. The [local model](../src/galactic.ts) adopts equal depths, avoiding a spurious separation from subtracting independently rounded distances from Earth.

The lookout lies about 127.1 light-years from the center and the gap lies 66 light-years out. This gives an illustrative flight of about 61.1 light-years. The turn starts at 96:20 and ends at 96:36. The camera holds a wide view from 96:44 to 96:58. At 96:50.25 the gap is 30 light-years ahead and the Galactic center is about 96 light-years away. Playback resumes during this wide view. The chart, range, automatic and one-off skips and the classic flight all use the [same range curve](../src/centauri.ts). The 60-second flight ends at 97:20.

The four chapters begin at 97:20, 100:30, 103:50 and 108:10. They form one continuous survey. All flybys, views of the streams and stellar orbits play in full. The camera uses light-years inside the clouds and nuclear cluster, AU near the red giant and S stars, and gravitational radii GM/c² near Sagittarius A*. A flare peaks at 114:25. The emission ring reading ends at 115:37.

## From the center to beyond the disk

At 115:45 Astra falls toward Sagittarius A* once more. Gravity bends the path. The engine fires along the direction of travel near closest approach at 116:21. The two [model conics](../src/outbound.ts) share a tangent there at 13.6 GM/c², about 0.577 AU from the center. Farther out the camera and range display use the same logarithmic distance curve. The flight clock compresses the journey.

Astra leaves the nucleus at 116:55. At 118:05 the camera begins an 88-second look back at the Milky Way. The turn toward Andromeda starts at 119:33. The engine lights at 119:44 and the last point of light disappears at 119:56. Replay becomes available at 120:00. The story ends on departure, with no arrival at M31. Both skip settings preserve this entire sequence.
