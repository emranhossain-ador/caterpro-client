const u = (id: string, w = 1200) => `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=${w}&q=75`;

/** One place to swap photography. SafeImage shows a branded fallback if a URL fails. */
export const IMG = {
  banquet: u("1555244162-803834f70033", 1600),
  wedding: u("1519225421980-715cb0215aed"),
  weddingTable: u("1511795409834-ef04bbd61622"),
  corporate: u("1511578314322-379afb476865"),
  conference: u("1540575467063-178a50c2df87"),
  birthday: u("1530103862676-de8c9debad1d"),
  cake: u("1578985545062-69928b1d9587"),
  outdoor: u("1555939594-58d7cb561ad1"),
  family: u("1547573854-74d2a71d0826"),
  spread: u("1504674900247-0877df9cc836"),
  plated: u("1414235077428-338989a2e8c0"),
  salad: u("1512621776951-a57141f2eefd", 600),
  soup: u("1547592166-23ac45744acd", 600),
  skewers: u("1555939594-58d7cb561ad1", 600),
  biryani: u("1563379091339-03b21ab4a4f8", 600),
  curry: u("1585937421612-70a008356fbe", 600),
  grill: u("1544025162-d76694265947", 600),
  pasta: u("1473093295043-cdd812d0e601", 600),
  dessert: u("1551024506-0bccd828d307", 600),
  sweets: u("1488477181946-6428a0291777", 600),
  drink: u("1513558161293-cdaf765ed2fd", 600),
  coffee: u("1495474472287-4d71bcdd2085", 600),
  chef: u("1556910103-1c02745aae4d"),
};
export const avatar = (id: string) => u(id, 200);
export const AVATARS = {
  a: avatar("1494790108377-be9c29b29330"),
  b: avatar("1500648767791-00dcc994a43e"),
  c: avatar("1438761681033-6461ffad8d80"),
  d: avatar("1507003211169-0a1dd7228f2d"),
};
