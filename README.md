# Grid Builder for After Effects

Grid Builder 1.2.2 creates a layout grid in the active composition using native After Effects guides. Use columns for a title layout, rows for horizontal alignment, or both for a full grid.

## Installation

Requires Adobe After Effects 16.1 or later.

1. [Download Grid Builder.jsx](https://raw.githubusercontent.com/thepixelsmith/AfterEffects_GridBuilder/main/Grid%20Builder.jsx).
2. Copy the file into the After Effects application folder under `Scripts/ScriptUI Panels/`.
3. Restart After Effects. Open **Window → Grid Builder.jsx** and dock the panel where you want it.

## Create a grid

**Existing guides are removed by default.** To keep them, uncheck **Remove existing guides before creating new ones** before clicking **Create Grid**.

1. Open the composition you want to work in.
2. Enable **Columns**, **Rows**, or both. Set each count and gutter separately. You can also specify a fixed column width or row height.
3. Set the margins. **Match Top** copies the top margin to the other three sides.
4. Click **Create Grid**.

For a three-column layout, enable columns, set the count to 3, and disable rows. Set the top margin to 60 px and click **Match Top** to give all four sides the same inset.

Hold **Shift** while clicking a pixel field’s **+** or **−** button to adjust by 10 px. Row and column counts always change by one.

**Clear Guides** removes all guides from the active composition, including guides you placed manually.

## Credits

Jerron Smith with OpenAI
