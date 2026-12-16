# Astra • Images and sound

Astra is a fictional deep space probe. The charts use a snapshot of the Solar System at 00:00 TDB on December 13, 2026. The journey compresses time. The team composed the flybys for the camera, increased the density of debris and used false color to show the heliopause. Some moons and dwarf planets have detailed maps of just one hemisphere, so the camera favors the best-mapped regions. The player carries its own media. The links below identify the sources.

## Astronomical imagery

- [Solar System Scope — Solar Textures](https://www.solarsystemscope.com/textures/) supplied Earth’s day, night, cloud and specular maps along with textures for the Sun, Mercury, Venus’s atmosphere, Mars, Saturn and its rings, Uranus and Neptune. The [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) license covers the original textures. This project converts, resizes, resamples, recolors, shades and lights them.
- [NASA SVS — Deep Star Maps 2020](https://svs.gsfc.nasa.gov/4851/) supplies the Milky Way and stars. Credit goes to the NASA/Goddard Space Flight Center Scientific Visualization Studio. The background combines, maps and compresses radiance from the 8K EXR map in galactic coordinates.
- [NASA SVS — CGI Moon Kit](https://svs.gsfc.nasa.gov/4720/) supplies LRO/LROC surface imagery and LOLA elevation. Credit goes to Ernie Wright, NASA/Goddard Space Flight Center Scientific Visualization Studio. Elevations at 64 samples per degree yield east–west and north–south slopes, which the player stores as tangent-space normals alongside the elevations.
- [NASA Planetary Data System — MGS MOLA MEGDR](https://pds-geosciences.wustl.edu/missions/mgs/megdr.html) supplies the relief of Mars. The project uses `megt90n000fb.img`, a 32-pixel-per-degree global elevation map from the Mars Orbiter Laser Altimeter on Mars Global Surveyor.
- [USGS Astrogeology — Mercury MESSENGER Global DEM 665m](https://astrogeology.usgs.gov/search/map/mercury_messenger_global_dem_665m) supplies Mercury’s terrain. This is the second version of the global digital elevation model from the Mercury Dual Imaging System. For both Mercury and Mars, the project aligns longitudes, resamples the grids, computes slopes and exaggerates some relief for the flybys. The fine cloud bands of giant planets, solar prominences, Io’s eruptions and the icy mist of Enceladus are procedural.
- [Cassini’s global map of Jupiter, PIA07782](https://science.nasa.gov/photojournal/cassinis-best-maps-of-jupiter-cylindrical-map/), comes from NASA/JPL/Space Science Institute. The renderer removes the duplicate edge of this December 2000 cylindrical map, applies latitude and longitude to an oblate spheroid and reconstructs the lighting and local contrast of the bands.
- The Great Red Spot close-up uses four [JunoCam observations from perijove 7](https://planetarydata.jpl.nasa.gov/img/data/juno/JNOJNC_0005/DATA/RDR/JUPITER/ORBIT_07/) by NASA/JPL-Caltech/SwRI/MSSS. The products from July 11, 2017 run from `JNCR_2017192_07C00059_V01` through `07C00062_V01`. The [NAIF trajectory and attitude data](https://naif.jpl.nasa.gov/pub/naif/JUNO/kernels/) and [camera model](https://naif.jpl.nasa.gov/pub/naif/JUNO/kernels/ik/juno_junocam_v03.ti) locate the narrow strips from each filter on the oblate planet. The ratio of red to blue sets the red coloration. Differences in brightness at several scales shape clouds and upper haze. The renderer supplies cloud height, lighting and fine detail.
- The western wake draws on [Juno PIA23606](https://science.nasa.gov/photojournal/the-great-red-spot/), with data from NASA/JPL-Caltech/SwRI/MSSS and image processing by Kevin M. Gill, © [CC BY](https://creativecommons.org/licenses/by/4.0/). The project adjusts brightness and color in a composite of two February 2019 images, then aligns the vortex with the other observations from different dates.
- [Hubble wind observations](https://science.nasa.gov/asset/hubble/winds-in-jupiters-great-red-spot/) inform the counterclockwise flow, which is faster around the rim. The animation combines alternating jets, elliptical circulation and smaller vortices in time-lapse. The changing cloud positions and Io’s transit are simulated.
- The early version and Jupiter thumbnail use the Hubble OPAL [Jupiter Global Map (2019)](https://science.nasa.gov/asset/hubble/jupiter-global-map-2019/). Credit goes to NASA, ESA, A. Simon (Goddard Space Flight Center) and M. H. Wong (University of California, Berkeley). A gradient fills the unobserved polar regions.
- NASA Science 3D model data supply [Vesta](https://science.nasa.gov/resource/vesta-3d-model/), [Ceres](https://science.nasa.gov/resource/ceres-3d-model/), [Io](https://science.nasa.gov/resource/io-3d-model/), [Europa](https://science.nasa.gov/resource/europa-3d-model/), [Titan](https://science.nasa.gov/resource/titan-3d-model/), [Enceladus](https://science.nasa.gov/resource/enceladus-3d-model/), [Triton](https://science.nasa.gov/resource/triton-3d-model/), [Pluto](https://science.nasa.gov/resource/pluto-3d-model/), [Charon](https://science.nasa.gov/resource/charon-3d-model/) and [Arrokoth](https://science.nasa.gov/resource/arrokoth-3d-model/). The project re-encodes material maps and extracts and quantizes geometry and UV coordinates for Vesta and Arrokoth. The destination thumbnails are new renders using these assets.
- NASA background material covers the [Solar System](https://science.nasa.gov/solar-system/solar-system-facts/), [planets](https://science.nasa.gov/solar-system/planets/), [moons](https://science.nasa.gov/asset/webb/moons-active-worlds/), [Arrokoth](https://science.nasa.gov/solar-system/kuiper-belt/arrokoth-2014-mu69/facts/) and [parts of the heliosphere](https://science.nasa.gov/learn/heat/resource/components-of-the-heliosphere/).
- This is an independent production. Use of these data does not imply endorsement.

## Looking back

The wide view uses the same maps as the flybys. Earth samples daylight, city lights, water and clouds separately. Jupiter combines Cassini’s global cloud map with Juno’s Great Red Spot observations. The ring texture controls the transparency of Saturn’s rings. Vesta and Arrokoth retain their irregular meshes. The renderer adjusts texture resolution according to each body’s size on screen.

The corona, prominences and zodiacal light are procedural. The distribution of rocky debris in the main belt and icy debris farther out is exaggerated in brightness, number and scale. Thin arcs trace each orbit, with color indicating depth.

## Alpha Centauri

The renderer simulates stellar photospheres, starspots, convection and coronae. Bundles of three-dimensional arcs trace plasma flowing along the magnetic field. The timing and shape of Proxima’s flare serve the shot. The chapter picker uses recolored versions of the Sun thumbnail for its stars.

The surfaces of Proxima d and b have yet to be mapped. `scripts/assets/proxima.cpp` generates both 4096 × 2048 height fields and their thumbnails. Terrain rises from the height field and receives light from the red dwarf. Rock and craters on d and ice, cloud and atmosphere on b are artistic interpretations. See the flight and observation notes for measurements and orbital sources.

## Barnard’s Star

The photosphere, granules, spots, corona and magnetic loops are generated at runtime. The landscapes of the four planets are speculative. `scripts/assets/barnard.cpp` produces four 4096 × 2048 terrain maps and menu icons. Individual channels store elevation, geological regions and surface features. The browser calculates relief, light and shadow. Low sunlight skims the basin on d. Lava moves along fissures on b. A separate layer of drifting dust casts shadows on the canyons of c. Three folded auroral curtains trace the magnetic field on the night side of e.

The third movement in `scripts/assets/barnard-score.hpp` gives each planet a short musical figure. Their repetitions follow the ratios of the orbital periods in the wide shot. The browser plays observation tones separately as the measurements appear.

## Sirius

Each star has a rotating three-dimensional surface shaded in real time. Bright patches and dark lanes drift across the blue-white photosphere of A. The hydrogen atmosphere of B is smoother with a sharper limb. Color, texture, flow and rotation speed are artistic interpretations. In the telescope view, deflected rays sample the same surface of A as the close pass. The flight and observation notes explain the viewing geometry and measurements.

The fourth movement of *Earthlight* is in `scripts/assets/sirius-score.hpp`. Four notes from the crossing return on brass at A and in a higher register at B. As the camera looks back, two voices from opposite sides converge on the same pitch and trade places.

## Voyager 1 and the Golden Record

- The spacecraft is a new model based on NASA’s [spacecraft description](https://science.nasa.gov/mission/voyager/spacecraft/), [dimensions](https://science.nasa.gov/mission/voyager/frequently-asked-questions/), [installation photograph PIA21740](https://science.nasa.gov/photojournal/voyager-installing-the-golden-record/) and [VTAD 3D model](https://science.nasa.gov/resource/voyager-3d-model/). The ten-sided equipment bus, 3.7 m dish, three thermoelectric generators and science platform are separate components. Fasteners, wiring, insulation, color and lighting reflect artistic choices.
- The real [magnetometer boom](https://pds.nasa.gov/data/vg1-j-pos-6-summ-s3coords-v1.1/vg_1501/document/mag/maginst.htm) extends about 13 m to reduce magnetic interference from the spacecraft. The [plasma wave antennas](https://pds.nasa.gov/data/vg1-j-spice-6-spk-v2.0/vg_1501/document/pws/pwsinst.htm) are about 10 m each. To fit both probes in one frame, these parts are 60% of their real length, about 7.8 m and 6 m respectively. The two low-field magnetometers remain at about 57% of the boom length and at its tip. The instrument panel gives the actual length.
- Textures for the cover and record come from the NASA/JPL [Golden Record cover archive](https://science.nasa.gov/mission/voyager/golden-record-cover/), specifically [Voyager Record Cover](https://science.nasa.gov/wp-content/uploads/2024/03/voyager-record-cover-446eb9.jpg) and [Voyager Gold Record](https://science.nasa.gov/wp-content/uploads/2024/03/voyager-gold-record-display.jpg). Each image sits on a separate 3D surface. Shaders render the metal, engraving, grooves and reflections as the camera moves. The cover briefly becomes transparent to show the record, which stays sealed in flight.
- The [record](https://science.nasa.gov/photojournal/voyagers-special-cargo-the-golden-record/) measures 12 inches or 30.48 cm across. Sources for materials, the cover and the contents include [NASA’s production account](https://science.nasa.gov/mission/voyager/making-of-the-golden-record/), the [contents list](https://science.nasa.gov/mission/voyager/golden-record-contents/) and the [Voyager 1 archive](https://science.nasa.gov/mission/voyager/voyager-1/). In this close-up a keyboard pulse repeats every 3.6 seconds, matching the playing speed engraved on the cover.

## Ephemeris and flight plan

[Flight data](navigation.en.md) explains the distances and methods for each leg. Inputs include NASA/JPL NAIF’s [DE440s planet ephemeris](https://naif.jpl.nasa.gov/pub/naif/generic_kernels/spk/planets/), [satellite ephemerides](https://naif.jpl.nasa.gov/pub/naif/generic_kernels/spk/satellites/), [asteroid ephemerides](https://naif.jpl.nasa.gov/pub/naif/generic_kernels/spk/asteroids/) and [New Horizons SPICE data](https://naif.jpl.nasa.gov/pub/naif/pds/data/nh-j_p_ss-spice-6-v1.0/nhsp_1000/data/spk/). Values for the speed of light, the astronomical unit and gravitational parameters come from [JPL’s astrodynamic parameters](https://ssd.jpl.nasa.gov/astro_par.html). The player only stores positions and velocities for the reference instant. Offline playback needs no external service.

## The coast at dawn

OpenAI’s image generation tool supplied `public/media/dawn.jpg`. It provides a static background for the sky and distant ocean. The 3D engine separately creates and animates the rocket, Astra, tower, separation hardware, flame and smoke.

### Original image prompt

Use case: photorealistic-natural. Generate a very wide 2.3:1 cinematic background plate, ideally 3840 x 1664, for a 3D rocket launch scene. It is a real IMAX shot at dawn, from a camera mounted 40 metres above the coastal wetlands facing out across a sprawling subtropical Atlantic launch site toward distant sea. The sky is the subject, filling the top 76% of the picture. Thin dark distant horizontal low coastline at 76 percent of the image height. Bottom quarter shows very distant coastal wetlands in shadow, access roads, tidal inlets reflecting sunrise, a few faraway low industrial buildings and pinprick golden lights. Expansive atmospheric depth. Rich velvety storm blue sky up top gradually changing to pale blue and saturated amber apricot along the horizon, a few breathtaking banks of large scattered photoreal cumulonimbus clouds above the sea flanking both sides of the scene, beautiful natural textures and rippling thin cirrus streaks. Dramatic shafts of golden sunlight raking the low clouds from a brilliant sun peeking through a narrow cloud gap on the LEFT at x=24%, y=63%, luminous silver linings. Space in the central sky. Photographic realism, subtle anamorphic film look, high dynamic range, fine crisp detail. The ambience is still and majestic, minutes before liftoff. This is only the distant landscape and sky. NO foreground objects, NO rocket, no launch pad or launch tower, no vehicles, no people, no explosions, no fire, no streaks, no space objects, no text of any kind, no UI, no letterbox bars.

## Music and sound

The original score, *Earthlight*, uses the synthesizer in `scripts/assets/score.cpp` for strings, bass, keyboard and metallic overtones. A four-note motif returns in Earth orbit, at Saturn and near the end of the flight. The Alpha Centauri movement in `scripts/assets/centauri-score.hpp` brings the three stars’ musical themes together in the wide shot. The countdown, ignition, stage separation and deployment sounds are also synthesized.

The record sequence uses ten original voices from NASA/JPL’s 1977 [Golden Record greetings in 55 languages](https://science.nasa.gov/mission/voyager/golden-record-contents/greetings/). The source is [Voyager Golden Record – Greetings In 55 Languages](https://commons.wikimedia.org/wiki/File:Voyager_Golden_Record_-_Greetings_In_55_Languages.mp3), whose archive page identifies it as public domain in the United States. The [timed transcript](https://commons.wikimedia.org/wiki/TimedText:Voyager_Golden_Record_-_Greetings_In_55_Languages.mp3.en.srt) identifies the languages. The sequence uses greetings only.

From 12:09.50 to 12:34.63 the voices are Korean, German, Hindi, Spanish, French, Mandarin, English, Japanese, Russian and Portuguese. They retain their original speed and pitch, with a new order and pauses. See `src/greetings.ts` for the original and on-screen timings. As the camera approaches, the mix brings the voices forward and reduces the reverberation. As the camera recedes, the voices fade and the echoes spread to either side. The sound is part of the film mix. The record stays sealed.

Web Audio synthesizes each observation tone in `src/sound.ts`. Two countdown notes sound for about 0.3 seconds when the first reading arrives for a body. The tone follows the player volume. D hides the readings and silences the tone while music and greetings continue.

## Software and fonts

Three.js uses the MIT license. Manrope, IBM Plex Mono and Noto Sans SC use the SIL Open Font License. The Chinese font is a subset containing the characters used by this player. The complete license texts are in `public/credits` and in the download under Mission notes and credits.

## The photosphere and wind of Arcturus

A procedural three-dimensional convection field drives the relief, bright cells and cool lanes. The renderer integrates the light from atmospheric gas along the line of sight and draws individual bundles of outflow. The fifth movement of Earthlight grows out of the Sirius cadence. Its low register follows the simulated oscillation. See [observations](observations.en.md) for the measurements.

## Betelgeuse and its dust cloud

The [photosphere](../src/shaders/betelgeuse.frag.glsl) and [silhouette](../src/shaders/betelgeuse.vert.glsl) sample the same evolving 3D convection field. Seen edge-on, the rising cells break up the horizon. [Fine filaments](../src/betelgeuseGas.ts) rise inside a [volume of gas](../src/shaders/redPlume.frag.glsl). We integrate light and extinction along each line of sight as the gas expands and cools. From Earth’s direction the dust obscures the southern hemisphere. This time-lapse model draws on [observations of the Great Dimming](observations.en.md#betelgeuse).

In [The Red Shoulder](../scripts/assets/betelgeuse-score.hpp), the sixth movement of *Earthlight*, two keyboard rhythms follow the rolling cells. Horns converge as the plume rises. High voices fade at minimum light and the four-note figure returns as the star brightens. The score and camera share [the timing of the eruption and minimum light](../src/betelgeuse.ts).

## Cygnus X-1

The supergiant, its wind and the jets are procedural. The same ray integral produces multiple images of the disk, companion and background stars. Close views use false color for high-energy emission. Radio observations inform the wide shot of the jets. See the [observations](observations.en.md). In the seventh movement of *Earthlight*, two voices exchange places in stereo during the orbit. Cross-rhythms in the inner flow give way to harmonics at the photon ring.

## Reconstructing Cassiopeia A

The [2023 model published by Chandra](https://chandra.si.edu/photo/2025/3dmodels/more.html#model23) supplies the shape of the broken shell. A. Jubett and N. Wolk (NASA/CXC/SAO) prepared the printable model from work by Salvatore Orlando (INAF, Palermo Astronomical Observatory). Astra uses the GLB version.

Two Webb infrared mosaics guide the distribution and orientation of the bright filaments.

- [MIRI image](https://science.nasa.gov/asset/webb/cassiopeia-a-miri-image/) from NASA, ESA, CSA, Danny Milisavljevic, Tea Temim and Ilse De Looze. Joseph DePasquale (STScI) processed the image.
- [NIRCam image](https://science.nasa.gov/asset/webb/cassiopeia-a-nircam-image/) from NASA, ESA, CSA, STScI, Danny Milisavljevic, Ilse De Looze and Tea Temim. Alyssa Pagan (STScI) processed the image.

We registered the mosaics, sampled the emission and estimated depths from the near and far sides of the 3D model. The offline file contains 178,100 samples with position, orientation, size and color. Individual depths, velocities and colors are illustrative. The colors cannot be used to measure elemental abundances. Shock fronts, wakes, the perforated sheet and the inner web evolve separately in space. Travel time determines which folds of distant dust glow in the light echo.

Near the neutron star, the renderer follows rays back from the camera. Rays that hit the star reveal a simulated pattern of thermal emission. Other rays trace back to the surrounding remnant and sky. Two background stars and their alignments are staged to reveal light bending. The actual star remains unresolved. See the [observation notes](observations.en.md).

In the eighth movement of Earthlight, Echoes, the same five notes return in the dust, the inner web and the view of the stellar limb. The final answer to that phrase shifts down in pitch by the gravitational frequency ratio of the model. The rhythm is a musical choice. No pulse period has been assigned to the star.

## The Crab Nebula and the sound of its pulsar

[Hubble’s 2024 visible-light image](https://science.nasa.gov/asset/hubble/crab-nebula-2024/) traces fine filaments of oxygen and sulfur. Credit goes to NASA, ESA, STScI and William Blair (JHU). [Webb’s NIRCam and MIRI image](https://science.nasa.gov/asset/webb/crab-nebula-nircam-and-miri-image/) adds infrared dust ridges and synchrotron light from the interior. Credit goes to NASA, ESA, CSA, STScI and Tea Temim (Princeton University). Joseph DePasquale of STScI processed both images.

NASA’s Francis J. Summers and Robert L. Hurt created the [three-dimensional model based on Chandra X-ray data](https://science.nasa.gov/3d-resources/crab-nebula/). The build script takes cross sections along the normal to the torus to estimate the path and width of each jet. The renderer moves knots and fine strands outward along these curves. [NASA’s account of the multiwavelength visualization](https://science.nasa.gov/missions/hubble/nasas-great-observatories-help-astronomers-build-a-3d-visualization-of-an-exploded-star/) explains what each band reveals.

The script registers the two images, then samples 119,000 visible and 101,000 infrared features using brightness gradients. Each sample carries a 3D position, axis, scale, elongation and emission color. Two uneven layers give the filaments depth. Near the pulsar, gravity bends light from the surrounding gas. Depth, magnetic fields, turbulence and exposure include artistic choices. The model cannot recover the depth or velocity of an individual knot.

### From telescope to headphones

The [third Fermi LAT catalog of gamma-ray pulsars](https://fermi.gsfc.nasa.gov/ssc/data/access/lat/3rd_PSR_catalog/) provides phase-aligned profiles for PSR J0534+2200. The RADIO_PROFILE extension of the companion FITS file identifies JBO (Jodrell Bank Observatory) and 1,400 MHz. For one turn the player uses 256 radio samples and 400 gamma-ray samples above 100 MeV. It subtracts a baseline and normalizes each profile to its own peak while keeping the relative phase. Compare the positions and shapes of the peaks. The two heights do not measure the relative energies of the bands.

Tianguan, the ninth movement of Earthlight, makes room for the radio signal at 49:54–50:12, 50:21–50:31 and 52:33–52:44. The sound repeats the measured average profile every 33.65 milliseconds. It preserves the main pulse and the interpulse. Averaging many rotations removes changes between individual pulses. In slow motion, a synthesized note marks close alignments between the camera and the magnetic axis. Listen at 1× for the original rhythm. Muting the player silences both music and pulses.

### Rebuilding the Crab assets

An ordinary build uses the shipped files. To regenerate the data, install FFmpeg and place these sources in `.work/raw/` or set `RAW_DIR` to their directory.

- Save the Hubble 3864 × 3864 JPEG as `HST-full.jpg` and the Webb 10509 × 9151 PNG as `JWST.png`.
- Save NASA’s original `Crab Nebula.glb` as `NASA.glb`.
- Extract `3PC_ProfileData/J0534+2200_3PC_data.asc` from `3PC_ProfileData_20250718.tgz` in the catalog and save it as `Crab.asc`.

In the project’s Node.js environment run `node scripts/assets/crab.mjs` to regenerate `public/media/crab.bin` and `src/crabData.ts`. Then run `sh scripts/assets/score.sh` with a C++17 compiler available to rebuild the soundtrack. Playback uses the embedded files offline.

## Eagle Nebula and the Pillars of Creation

- [NASA / STScI · Pillars of Creation Model for 3D Printing](https://science.nasa.gov/asset/webb/pillars-of-creation-model-for-3d-printing/) — Leah Hustak and Ralf Crawford (STScI). [All Four Pillars (Positioning Reference)](https://assets.science.nasa.gov/content/dam/science/missions/webb/outreach/migrated/2024/STScI-01HZ7N38N8CXJGNQCCJMPSET2P.tif/jcr:content/renditions/All%20Four%20Pillars%20%28Positioning%20Reference%29.stl) → `pillars.stl`.
- [ESO · Eagle Nebula, Wide Field Imager, eso0926a](https://www.eso.org/public/images/eso0926a/) — ESO, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), [ESO terms](https://www.eso.org/public/outreach/copyright/). [4000 × 4000](https://cdn.eso.org/images/publicationjpg/eso0926a.jpg) → `wfi.jpg`.
- [ESA/Hubble · heic1501a](https://esahubble.org/images/heic1501a/) — NASA, ESA/Hubble and the Hubble Heritage Team. [3835 × 4000](https://cdn.esahubble.org/archives/images/publicationjpg/heic1501a.jpg) → `hst.jpg`.
- [ESA/Webb · weic2216a](https://esawebb.org/images/weic2216a/) — NASA, ESA, CSA, STScI. Image processing by Joseph DePasquale, Anton M. Koekemoer and Alyssa Pagan (STScI). [1200 × 1200](https://cdn.esawebb.org/archives/images/large/weic2216a.jpg) → `nir.jpg`.

The [asset builder](../scripts/assets/eagle.mjs) verifies SHA-256 hashes for all four inputs. The [voxelizer](../scripts/assets/pillars.cpp) reads the 737,170 triangles of the NASA and STScI positioning reference and preserves the relative placement of the four clouds in a 208 × 320 × 384 grid. Two channels store signed distance and illumination from the direction of NGC 6611.

A [modeled molecular cloud](../scripts/assets/molecular-cloud.hpp) extends the bases of the pillars into a 176 × 160 × 192 grid of branches, sheltered gas and curtains of dust. Its shape and depth are artistic interpretations. Each ray accumulates absorption, scattering and emission through the diffuse and dense clouds in depth order. A further 5,099 strands trace photoevaporating gas from illuminated ridges toward the cluster.

The [optical processing step](../scripts/assets/eagle-fields.cpp) suppresses point sources in the ESO wide field and the Hubble close view. It extracts a 2,048 × 2,048 field of four coefficients from each image. The ESO field guides the distribution of emission and dark lanes. Hubble constrains ridge brightness, color variation and folds on the front side. Three-dimensional density and incident light determine the side and rear views. Colors are interpretive and the coefficients describe relative intensity.

The rendered field combines 11,940 peaks from the ESO image, 11,200 from the Webb near-infrared view and 1,019 from Hubble with 10 additional bright cluster cores. The 24,169 points may include repeat detections across bands and cannot be used to count stars. Line-of-sight distances, color temperatures, wind cavities and small-scale gas motions include modeled detail.

To rebuild, place the four files under the names above in `.work/m16/`, select the project’s Node.js version with fnm and run `node scripts/assets/eagle.mjs` from the project root. Set `RAW_DIR` to change the input and scratch directory and `OUTPUT_DIR` to select an existing output directory. The builder requires a C++17 compiler and FFmpeg. The two grids, turbulence, streams and stars go into `public/media/eagle.bin`. Both optical fields go into `public/media/eagle-light.bin`. Normal builds use these two bundled files. Offline playback requires neither the source images nor a network connection.

At 65:36 the camera pulls back from one protostar to reveal [its neighbors](../src/eagleFactory.ts) along ten filaments in Pillar 2. The simulation places 166 additional systems inside the 3D cloud and calculates how much dust lies in front of each one. Each [disk](../src/shaders/embryos.frag.glsl) has its own orientation, spin and envelope. [Streams of gas](../src/shaders/youngInfall.vert.glsl) wind down onto 29 of the larger disks, and 12 systems have [short jets](../src/shaders/youngJets.frag.glsl). These counts are artistic choices. The [observation notes](./observations.en.md) explain the extent of the M16 survey. At 65:44 glass harmonics and keyboard phrases enter from alternate sides of the stereo field.

[First Light](../scripts/assets/eagle-score.hpp), movement X of *Earthlight*, continues the final notes of movement IX. Four parts spread across the stereo field as the clouds separate. The pace rises near the disk and a musical accent meets the tracked knot at the shock. Flow and impact sounds serve the story. The placement of three young objects follows [NASA’s description of the joint Hubble and Webb visualization](https://science.nasa.gov/missions/hubble/new-hubble-webb-pillars-of-creation-visualization/). The camera paths, gas animation, accretion model and music were made for Astra.

## The winds and dust of WR 104

The [binary model](../src/wr104.ts) uses the orbital period, masses, wind speeds and mass-loss rates to locate the stars and the apex of the shock. The [flow model](../src/wr104Flow.ts) retains each parcel’s launch direction. The rounded bow opens downstream into a shell with an illustrative asymptotic half-angle of 19°. Each frame computes the shell from the launch times. The polar, side and Earth views share the same geometry. The [observation notes](observations.en.md#wr-104-and-the-pinwheel-nebula) give the infrared measurements, spectroscopic orbit and model inputs.

[Gas and carbon grains](../src/wr104Layers.ts) travel outward along the shell. The two [stellar winds](../src/shaders/wrWind.vert.glsl) originate at their respective stars. The [shell wall](../src/shaders/wrSheet.frag.glsl) brightens along a tangent. Brightness and color change with the age of the outflow. The infrared signal fades slightly during each approach so the stars stand out against the passing ridges. As the camera pulls back, cooler dust in the outer coils becomes visible. The stellar surfaces, clumps, filaments, particles, false colors and exposure are procedural. Playback requires no additional images or network access.

The [renderer](../src/wr104Layers.ts) draws the stars, shock, bright inner coils and tracked dust knot at the main image resolution. The fainter outer coils and diffuse glow use separate, lower-resolution buffers. All layers share the same camera and orbital clock and are combined in linear light before tone mapping.

[One Revolution](../scripts/assets/wr104-score.hpp), movement XI of *Earthlight*, enters over the last notes of *First Light*. Low brass and glass harmonics follow the two stars and intertwine at the shock. Starting at 78:52 a keyboard line spans one orbit in nine notes. The [score clock](../scripts/assets/score-clock.mjs) places a note every 45° of orbital motion, so the first and last notes fall at the same orientation.

## The Arches Cluster

The [catalog of sightlines](../src/archesCatalogue.ts) uses [Table A.1](https://arxiv.org/pdf/1803.09567#page=17) and [supplementary Table 1](https://arxiv.org/pdf/1812.05436#page=8) from Clark and colleagues. It projects 108 J2000 source directions onto a tangent plane centered on the Hubble field. Blends remain combined. Available F205W magnitudes inform the brightness ranking. Depths are simulated. The two components of F2 follow a separate [binary orbit](observations.en.md#the-arches-cluster-and-the-eclipsing-binary-f2).

The [population model](../src/archesPopulation.ts) distributes 118,700 stellar samples across the core and outskirts, plus additional bright stars and a field toward the Galactic center. The most massive stars concentrate near the center. When the cluster is unresolved, the renderer samples the faint stars and compensates for the missing light. Individual stars appear as the angular extent increases. Parallax, light on the spacecraft and the sources of the stellar winds share the same 3D positions. [Hubble’s infrared observations](https://science.nasa.gov/asset/hubble/arches-cluster/) guide the composition and density. Stellar colors, surface details, winds, glowing gas and folds of dust are procedural.

The Arched Filaments draw on [combined Hubble and SOFIA observations](https://irsa.ipac.caltech.edu/data/SOFIA/docs/data/selected-highlights-data-archive/galactic-center/exploring-cmz-arches-cluster/index.html). The [cloud model](../src/shaders/archesMedium.frag.glsl) integrates emission and dust extinction along each line of sight. A [separate pass](../src/shaders/archesRims.frag.glsl) resolves the illuminated edges and dark strands at the same resolution as the stars on approach and departure. Depth, local motion and color are artistic interpretations.

[A Sky Full of Suns](../scripts/assets/arches-score.hpp) is movement XII of *Earthlight*. A single voice answers a low sustained note in the distant shot. As Astra enters the core, melodies intertwine from different directions. F2’s orbital parameters set the harmonic cues near both conjunctions. The player synthesizes each short observation tone separately.

## The Galactic center

WebGL draws all four chapters in real time. Observations guide structure, color and scale. The clouds, stellar surfaces, winds, gas streams, stellar trails and black hole image are generated procedurally. All resources required for playback are available offline. See [the observing notes](./observations.en.md#the-galactic-center) for the measurements and papers.

- The [Central Molecular Zone](../src/shaders/centreCloud.glsl) integrates extinction and emission along each line of sight. The [fine edges](../src/shaders/centreFront.frag.glsl) share the same density variations as the volume. Moving through the gap changes which stars shine through the ridges and the cavity around the nursery.
- The [nuclear cluster and bulge](../src/galacticStars.ts) use 536,000 stellar samples in three dimensions, or 227,000 in compact mode. The renderer [integrates unresolved starlight](../src/shaders/centreNucleus.glsl) along each line of sight and draws brighter stars individually so they show parallax. Two dust lanes at different depths obscure stars behind them while leaving foreground stars clear. The population size, brightness and individual locations are illustrative.
- The flybys show [convection on the red giant](../src/shaders/centreGiant.frag.glsl) and bow shocks around young stars.
- The [Minispiral](../src/galacticPlasma.ts) has separate volumes and tilted ionization fronts for the Northern Arm, Eastern Arm and Western Arc. Their projected overlaps change as the camera moves. Twelve illustrative wind sources each have a pair of [bow shock surfaces](../src/shaders/minispiralBow.vert.glsl).
- The [S stars](../src/galacticOrbits.ts) follow 23 orbits on a common clock. Earlier 3D positions form the short trails. In the strong field, a [ray integrator](../src/cygnusGravity.ts) accounts for capture, escape and multiple turns. The [lens](../src/shaders/sagittarius.frag.glsl) samples the nuclear cluster along each escaping direction and collects [plasma emission](../src/shaders/sagittariusFlow.glsl) along the path. Differential rotation shears a bright flare as it fades.

[The Heart of the Milky Way](../scripts/assets/galactic-score.hpp), movement XIII of *Earthlight*, begins with a sustained bass note in the clouds. The [score clock](../scripts/assets/score-clock.mjs) uses equal angles on the orbits of S2 and S301 to place notes closer together near pericenter. As the flare subsides the four-note figure from liftoff returns.

## From the bulge to the whole galaxy

As the camera leaves the bulge, it turns to a nearly face-on view. Two major arms extend from the ends of a golden bar, following [Spitzer’s illustration of the Milky Way](https://science.nasa.gov/photojournal/our-milky-way-gets-a-makeover-artist-concept/). [Gaia’s reconstruction](https://www.esa.int/media/the-best-milky-way-map-by-gaia) shows more arms with lower contrast. The film retains broken spurs and takes artistic liberties with the brightness of the main arms and the shapes of the dust lanes.

The [Milky Way](../src/milkyWay.ts) is a real-time 3D model. The [arm model](../src/shaders/galaxyDensity.frag.glsl) separates old stars, young associations, dust and ionized hydrogen. [Stars](../src/galaxyStars.ts) rotate with the arms and show parallax as Astra climbs. The [lighting model](../src/shaders/galaxyLight.frag.glsl) integrates light from older stars through a thick disk and concentrates the young associations in a thinner layer, preserving fine structure where clusters meet dust lanes. [Andromeda](../src/shaders/andromeda.frag.glsl) has an independent inclined disk, bulge and dust rings.

[Beyond the Milky Way](../scripts/assets/outbound-score.hpp), movement XIV of *Earthlight*, brings the notes closer together during the dive. Strings and brass answer across the stereo field as the spiral arms unfold. The last chord decays after the probe vanishes.
