# Bklit UI sparkline (MIT)

Source copied from the official shadcn registry on 2026-12-21:
- https://bklit.com/r/sparkline.json
- https://bklit.com/r/utils.json
- https://bklit.com/r/chart-context.json
- https://bklit.com/r/chart-animation.json

Sparkline and geometry source are vendored; only the utils import alias is adapted to our directory layout. The chart context and animation dependency are reduced to the original CSS variable map and easing constant used by Sparkline, rather than bundling unrelated chart features. MIT copyright and terms from https://github.com/bklit/bklit-ui/blob/main/LICENSE are preserved in LICENSE and distributed with the bundle. No Studio or Pro code.
