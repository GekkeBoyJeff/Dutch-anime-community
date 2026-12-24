-- pgTAP tests that a block's tile may be "Geel" ('yellow') besides the five other colorsets, and nothing else.

begin;

select plan(4);

-- The check is a pure function of the block, so it is called directly and nothing is stored.
select ok(
	private.is_block_shape('{"id": "a", "block": "MediaText", "props": {"colorset": "yellow"}}'),
	'a tile may be yellow'
);
select ok(
	private.is_block_shape('{"id": "a", "block": "MediaText", "props": {"colorset": "primary"}}'),
	'a tile may still be one of the five it had'
);
select ok(
	private.is_block_shape('{"id": "a", "block": "MediaText", "props": {}}'),
	'a tile may have no colour of its own'
);
select ok(
	not private.is_block_shape('{"id": "a", "block": "MediaText", "props": {"colorset": "neon"}}'),
	'a colour outside the colorsets is refused'
);

select * from finish();

rollback;
