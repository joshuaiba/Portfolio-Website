/**
 * Which approved media ID each illustrative kit photo stands in for.
 *
 * IDs match content/import-assets.csv. When Joshua's photo for an ID is added
 * to content/collection.json → media[], every page showing the stand-in
 * switches to it (board, section page, detail page, photo roll).
 */
export const STAND_INS: Record<string, string> = {
  'newport-pier': 'newport-cover',
  'newport-surf': 'newport-detail',
  'huntington-pier': 'huntington-cover',
  'seal-shore': 'seal-beach-cover',
  'big-bear-ridge': 'big-bear-cover',
  'big-bear-snow': 'big-bear-detail',
  'coast-road': 'trip-five-cover',
  'festival-wheel': 'camp-flog-gnaw-cover',
  'festival-lights': 'camp-flog-gnaw-detail',
  'stage-indigo': 'daniel-caesar-cover',
  'concert-detail': 'daniel-caesar-detail',
  'seastate-study': 'seastate-overview',
  'heliotap-study': 'heliotap-overview',
  'cognitrack-study': 'cognitrack-overview',
  'index-cyanotype': 'about-portrait',
};

/** Alt text for the illustrative stand-ins (development only). */
export const ILLUSTRATION_ALT: Record<string, string> = {
  'newport-pier': 'Illustration: under a pier at sunset, waves running between the pilings',
  'newport-surf': 'Illustration: foamy surf on wet sand',
  'huntington-pier': 'Illustration: a long pier over the surf line',
  'seal-shore': 'Illustration: a quiet beach with dune grass',
  'big-bear-ridge': 'Illustration: a snowy pine ridge',
  'big-bear-snow': 'Illustration: ski tracks in fresh snow',
  'coast-road': 'Illustration: a coastal road at golden hour',
  'festival-wheel': 'Illustration: a festival Ferris wheel and palm trees at dusk',
  'festival-lights': 'Illustration: a lit carnival ride',
  'stage-indigo': 'Illustration: a stage spotlight over a crowd in indigo light',
  'concert-detail': 'Illustration: soft purple concert lights',
  'seastate-study': 'Concept study: a pier in breaking surf for SeaState',
  'heliotap-study': 'Concept study: scattered event photos for Heliotap',
  'cognitrack-study': 'Concept study: memory cards for CogniTrack',
  'index-cyanotype': 'Illustration: cyanotype of a pier',
};
