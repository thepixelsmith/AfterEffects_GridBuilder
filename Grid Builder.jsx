// Grid Guide Builder
// Version: 1.2.2
// Author: Jerron Smith with OpenAI
// Description:
// Dockable After Effects ScriptUI panel that creates guide-based layout grids
// in the active composition using native AE comp guides.
//
// Features:
// - Independent Columns and Rows sections
// - Separate gutter controls for columns and rows
// - Optional fixed column width / row height
// - Margins with Match Top utility
// - Remove existing guides before creating new ones
// - Shift-click on px steppers = +/-10
// - Rows / Columns count steppers always change by 1
//
// Requirements:
// After Effects 16.1+
//
// Install:
// Save as GridGuideBuilder.jsx
// Place in:
// Applications/Adobe After Effects <version>/Scripts/ScriptUI Panels/
// Then restart After Effects.
//
// Usage:
// Window > Grid Guide Builder

(function GridGuideBuilder(thisObj) {

    function buildUI(thisObj) {
        var pal = (thisObj instanceof Panel)
            ? thisObj
            : new Window("palette", "Grid Guide Builder", undefined, { resizeable: true });

        if (!pal) return pal;

        pal.orientation = "column";
        pal.alignChildren = ["fill", "top"];
        pal.spacing = 6;
        pal.margins = 10;

        // -------------------------------------------------
        // Helpers
        // -------------------------------------------------

        function getNumericPart(str) {
            if (str === undefined || str === null) return "";
            str = String(str);
            str = str.replace(/px/ig, "");
            str = str.replace(/[^\d\.\-]/g, "");
            return str;
        }

        function ensurePxString(str, fallback, minValue) {
            var n = parseFloat(getNumericPart(str));
            if (isNaN(n)) n = fallback;
            if (minValue !== undefined && n < minValue) n = minValue;
            return n + " px";
        }

        function parseUnitValue(str, fieldName, minValue) {
            var n = parseFloat(getNumericPart(str));
            if (isNaN(n)) {
                throw new Error(fieldName + " must be a number.");
            }
            if (minValue !== undefined && n < minValue) {
                n = minValue;
            }
            return n;
        }

        function parsePlainNumber(str, fieldName, minValue) {
            var n = parseInt(str, 10);
            if (isNaN(n)) {
                throw new Error(fieldName + " must be a whole number.");
            }
            if (minValue !== undefined && n < minValue) {
                n = minValue;
            }
            return n;
        }

        function getShiftMultiplier() {
            try {
                var k = ScriptUI.environment.keyboardState;
                if (k && k.shiftKey) return 10;
            } catch (err) {}
            return 1;
        }

        function uniqueSortedInts(arr) {
            var map = {};
            var out = [];
            for (var i = 0; i < arr.length; i++) {
                var v = Math.round(arr[i]);
                if (!map[v]) {
                    map[v] = true;
                    out.push(v);
                }
            }
            out.sort(function (a, b) { return a - b; });
            return out;
        }

        function getActiveComp() {
            var item = app.project && app.project.activeItem;
            if (!item || !(item instanceof CompItem)) {
                alert("Please make sure a composition is active.");
                return null;
            }
            return item;
        }

        function clearAllGuides(comp) {
            if (!comp || !comp.guides) return;
            for (var i = comp.guides.length - 1; i >= 0; i--) {
                comp.removeGuide(i);
            }
        }

        // -------------------------------------------------
        // Field Builders
        // -------------------------------------------------

        function makeCompactStepper(parent) {
            var stepGroup = parent.add("group");
            stepGroup.orientation = "column";
            stepGroup.alignChildren = ["fill", "fill"];
            stepGroup.spacing = 0;
            stepGroup.margins = [0, 0, 0, 0];

            var plusBtn = stepGroup.add("button", undefined, "+");
            var minusBtn = stepGroup.add("button", undefined, "-");

            plusBtn.preferredSize = [18, 10];
            minusBtn.preferredSize = [18, 10];

            return {
                group: stepGroup,
                plus: plusBtn,
                minus: minusBtn
            };
        }

        function makeUnitField(parent, labelText, defaultValue, stepValue, labelWidth, spacingOverride, editChars, minValue) {
            var g = parent.add("group");
            g.orientation = "row";
            g.alignChildren = ["left", "center"];
            g.spacing = (spacingOverride !== undefined) ? spacingOverride : 2;
            g.margins = [0, 0, 0, 0];

            var st = g.add("statictext", undefined, labelText);
            st.preferredSize.width = (labelWidth !== undefined) ? labelWidth : 56;

            var et = g.add("edittext", undefined, defaultValue + " px");
            et.characters = (editChars !== undefined) ? editChars : 5;

            var stepper = makeCompactStepper(g);

            et.onChange = function () {
                et.text = ensurePxString(et.text, defaultValue, minValue);
            };

            stepper.plus.onClick = function () {
                var v = parseFloat(getNumericPart(et.text));
                if (isNaN(v)) v = defaultValue;
                v += stepValue * getShiftMultiplier();
                if (minValue !== undefined && v < minValue) v = minValue;
                et.text = v + " px";
                et.notify("onChange");
            };

            stepper.minus.onClick = function () {
                var v = parseFloat(getNumericPart(et.text));
                if (isNaN(v)) v = defaultValue;
                v -= stepValue * getShiftMultiplier();
                if (minValue !== undefined && v < minValue) v = minValue;
                et.text = v + " px";
                et.notify("onChange");
            };

            return {
                group: g,
                label: st,
                input: et,
                up: stepper.plus,
                down: stepper.minus
            };
        }

        function makeIntField(parent, labelText, defaultValue, stepValue, labelWidth, spacingOverride, editChars, minValue) {
            var g = parent.add("group");
            g.orientation = "row";
            g.alignChildren = ["left", "center"];
            g.spacing = (spacingOverride !== undefined) ? spacingOverride : 2;
            g.margins = [0, 0, 0, 0];

            var st = g.add("statictext", undefined, labelText);
            st.preferredSize.width = (labelWidth !== undefined) ? labelWidth : 56;

            var et = g.add("edittext", undefined, String(defaultValue));
            et.characters = (editChars !== undefined) ? editChars : 4;

            var stepper = makeCompactStepper(g);

            et.onChange = function () {
                var v = parseInt(et.text, 10);
                if (isNaN(v)) v = defaultValue;
                if (minValue !== undefined && v < minValue) v = minValue;
                et.text = String(v);
            };

            stepper.plus.onClick = function () {
                var v = parseInt(et.text, 10);
                if (isNaN(v)) v = defaultValue;
                v += stepValue;
                if (minValue !== undefined && v < minValue) v = minValue;
                et.text = String(v);
                et.notify("onChange");
            };

            stepper.minus.onClick = function () {
                var v = parseInt(et.text, 10);
                if (isNaN(v)) v = defaultValue;
                v -= stepValue;
                if (minValue !== undefined && v < minValue) v = minValue;
                et.text = String(v);
                et.notify("onChange");
            };

            return {
                group: g,
                label: st,
                input: et,
                up: stepper.plus,
                down: stepper.minus
            };
        }

        function setSectionEnabled(section, enabled) {
            if (!section) return;
            for (var i = 0; i < section.length; i++) {
                section[i].enabled = enabled;
            }
        }

        // -------------------------------------------------
        // Grid Math
        // -------------------------------------------------

        function buildAxisGuidesEven(startMargin, endMargin, totalSize, divisions, gutter, axisLabel) {
            if (divisions < 1) throw new Error(axisLabel + " count must be 1 or greater.");
            if (gutter < 1) throw new Error(axisLabel + " gutter must be 1 px or greater.");
            if (startMargin < 0 || endMargin < 0) throw new Error("Margins cannot be negative.");

            var usable = totalSize - startMargin - endMargin;
            if (usable <= 0) throw new Error("Margins are too large for the composition size.");

            var totalGutter = gutter * (divisions - 1);
            var contentSpan = usable - totalGutter;
            if (contentSpan <= 0) throw new Error(axisLabel + " settings leave no room for cells.");

            var cellSize = contentSpan / divisions;
            var guides = [];
            var pos = startMargin;

            guides.push(pos);

            for (var i = 0; i < divisions - 1; i++) {
                pos += cellSize;
                guides.push(pos);
                pos += gutter;
                guides.push(pos);
            }

            guides.push(totalSize - endMargin);

            return uniqueSortedInts(guides);
        }

        function buildAxisGuidesFixed(startMargin, endMargin, totalSize, divisions, gutter, cellSize, axisLabel) {
            if (divisions < 1) throw new Error(axisLabel + " count must be 1 or greater.");
            if (gutter < 1) throw new Error(axisLabel + " gutter must be 1 px or greater.");
            if (cellSize <= 0) throw new Error(axisLabel + " size must be greater than 0.");
            if (startMargin < 0 || endMargin < 0) throw new Error("Margins cannot be negative.");

            var usable = totalSize - startMargin - endMargin;
            if (usable <= 0) throw new Error("Margins are too large for the composition size.");

            var required = (cellSize * divisions) + (gutter * (divisions - 1));
            if (required > usable) {
                throw new Error(axisLabel + " settings exceed the available space inside the margins.");
            }

            var guides = [];
            var pos = startMargin;
            guides.push(pos);

            for (var i = 0; i < divisions - 1; i++) {
                pos += cellSize;
                guides.push(pos);
                pos += gutter;
                guides.push(pos);
            }

            guides.push(startMargin + required);

            return uniqueSortedInts(guides);
        }

        function createGridGuides(comp, settings) {
            var allVertical = [];
            var allHorizontal = [];

            if (settings.clearExisting) {
                clearAllGuides(comp);
            }

            if (settings.columnsEnabled) {
                if (settings.columnWidth <= 0) {
                    allVertical = buildAxisGuidesEven(
                        settings.left,
                        settings.right,
                        comp.width,
                        settings.columns,
                        settings.columnGutter,
                        "Column"
                    );
                } else {
                    allVertical = buildAxisGuidesFixed(
                        settings.left,
                        settings.right,
                        comp.width,
                        settings.columns,
                        settings.columnGutter,
                        settings.columnWidth,
                        "Column"
                    );
                }
            }

            if (settings.rowsEnabled) {
                if (settings.rowHeight <= 0) {
                    allHorizontal = buildAxisGuidesEven(
                        settings.top,
                        settings.bottom,
                        comp.height,
                        settings.rows,
                        settings.rowGutter,
                        "Row"
                    );
                } else {
                    allHorizontal = buildAxisGuidesFixed(
                        settings.top,
                        settings.bottom,
                        comp.height,
                        settings.rows,
                        settings.rowGutter,
                        settings.rowHeight,
                        "Row"
                    );
                }
            }

            for (var i = 0; i < allVertical.length; i++) {
                comp.addGuide(1, allVertical[i]);
            }

            for (var j = 0; j < allHorizontal.length; j++) {
                comp.addGuide(0, allHorizontal[j]);
            }
        }

        function readSettings() {
            return {
                columnsEnabled: enableColumnsChk.value,
                rowsEnabled: enableRowsChk.value,

                columns: parsePlainNumber(columnsCountField.input.text, "Columns", 1),
                columnGutter: parseUnitValue(columnsGutterField.input.text, "Column gutter", 1),
                columnWidth: parseUnitValue(columnsWidthField.input.text, "Column width", 0),

                rows: parsePlainNumber(rowsCountField.input.text, "Rows", 1),
                rowGutter: parseUnitValue(rowsGutterField.input.text, "Row gutter", 1),
                rowHeight: parseUnitValue(rowsHeightField.input.text, "Row height", 0),

                top: parseUnitValue(topField.input.text, "Top margin", 0),
                right: parseUnitValue(rightField.input.text, "Right margin", 0),
                bottom: parseUnitValue(bottomField.input.text, "Bottom margin", 0),
                left: parseUnitValue(leftField.input.text, "Left margin", 0),

                clearExisting: clearExistingChk.value
            };
        }

        // -------------------------------------------------
        // UI - Grid Settings
        // -------------------------------------------------

        var gridPanel = pal.add("panel", undefined, "Grid Settings");
        gridPanel.orientation = "column";
        gridPanel.alignChildren = ["fill", "top"];
        gridPanel.spacing = 6;
        gridPanel.margins = 8;

        var gridRow = gridPanel.add("group");
        gridRow.orientation = "row";
        gridRow.alignChildren = ["fill", "top"];
        gridRow.spacing = 10;

        // Columns block
        var columnsGroup = gridRow.add("panel", undefined, "Columns");
        columnsGroup.orientation = "column";
        columnsGroup.alignChildren = ["fill", "top"];
        columnsGroup.spacing = 4;
        columnsGroup.margins = 8;

        var enableColumnsChk = columnsGroup.add("checkbox", undefined, "Enable");
        enableColumnsChk.value = true;

        var columnsControls = [];

        var columnsCountField = makeIntField(columnsGroup, "Count:", 6, 1, 44, 1, 4, 1);
        columnsControls.push(columnsCountField.group);

        var columnsGutterField = makeUnitField(columnsGroup, "Gutter:", 20, 1, 44, 1, 5, 1);
        columnsControls.push(columnsGutterField.group);

        var columnsWidthField = makeUnitField(columnsGroup, "Width:", 0, 1, 44, 1, 5, 0);
        columnsControls.push(columnsWidthField.group);

        // Rows block
        var rowsGroup = gridRow.add("panel", undefined, "Rows");
        rowsGroup.orientation = "column";
        rowsGroup.alignChildren = ["fill", "top"];
        rowsGroup.spacing = 4;
        rowsGroup.margins = 8;

        var enableRowsChk = rowsGroup.add("checkbox", undefined, "Enable");
        enableRowsChk.value = true;

        var rowsControls = [];

        var rowsCountField = makeIntField(rowsGroup, "Count:", 6, 1, 44, 1, 4, 1);
        rowsControls.push(rowsCountField.group);

        var rowsGutterField = makeUnitField(rowsGroup, "Gutter:", 20, 1, 44, 1, 5, 1);
        rowsControls.push(rowsGutterField.group);

        var rowsHeightField = makeUnitField(rowsGroup, "Height:", 0, 1, 44, 1, 5, 0);
        rowsControls.push(rowsHeightField.group);

        // -------------------------------------------------
        // UI - Margins
        // -------------------------------------------------

        var marginsPanel = pal.add("panel", undefined, "");
        marginsPanel.orientation = "column";
        marginsPanel.alignChildren = ["fill", "top"];
        marginsPanel.spacing = 5;
        marginsPanel.margins = 8;

        var marginsHeader = marginsPanel.add("group");
        marginsHeader.orientation = "row";
        marginsHeader.alignChildren = ["center", "center"];
        marginsHeader.spacing = 4;

        var marginsTitle = marginsHeader.add("statictext", undefined, "Margins");
        marginsTitle.alignment = ["left", "center"];

        var headerSpacer = marginsHeader.add("group");
        headerSpacer.alignment = ["fill", "fill"];

        var matchTopBtn = marginsHeader.add("button", undefined, "Match Top");
        matchTopBtn.preferredSize = [70, 20];

        var marginRow1 = marginsPanel.add("group");
        marginRow1.orientation = "row";
        marginRow1.alignChildren = ["fill", "top"];
        marginRow1.spacing = 8;

        var marginRow2 = marginsPanel.add("group");
        marginRow2.orientation = "row";
        marginRow2.alignChildren = ["fill", "top"];
        marginRow2.spacing = 8;

        var marginCol1A = marginRow1.add("group");
        marginCol1A.orientation = "column";
        marginCol1A.alignChildren = ["fill", "top"];

        var marginCol1B = marginRow1.add("group");
        marginCol1B.orientation = "column";
        marginCol1B.alignChildren = ["fill", "top"];

        var marginCol2A = marginRow2.add("group");
        marginCol2A.orientation = "column";
        marginCol2A.alignChildren = ["fill", "top"];

        var marginCol2B = marginRow2.add("group");
        marginCol2B.orientation = "column";
        marginCol2B.alignChildren = ["fill", "top"];

        var topField = makeUnitField(marginCol1A, "Top:", 40, 1, 38, 0, 5, 0);
        var rightField = makeUnitField(marginCol1B, "Right:", 40, 1, 38, 0, 5, 0);
        var bottomField = makeUnitField(marginCol2A, "Bottom:", 40, 1, 38, 0, 5, 0);
        var leftField = makeUnitField(marginCol2B, "Left:", 40, 1, 38, 0, 5, 0);

        // -------------------------------------------------
        // UI - Options / Buttons
        // -------------------------------------------------

        var optionsPanel = pal.add("panel", undefined, "Options");
        optionsPanel.orientation = "column";
        optionsPanel.alignChildren = ["left", "top"];
        optionsPanel.spacing = 5;
        optionsPanel.margins = 8;

        var clearExistingChk = optionsPanel.add("checkbox", undefined, "Remove existing guides before creating new ones");
        clearExistingChk.value = true;

        var btnGroup = pal.add("group");
        btnGroup.orientation = "row";
        btnGroup.alignChildren = ["fill", "center"];
        btnGroup.spacing = 6;

        var createBtn = btnGroup.add("button", undefined, "Create Grid");
        var clearBtn = btnGroup.add("button", undefined, "Clear Guides");

        createBtn.preferredSize.width = 96;
        clearBtn.preferredSize.width = 88;

        // -------------------------------------------------
        // Events
        // -------------------------------------------------

        enableColumnsChk.onClick = function () {
            setSectionEnabled(columnsControls, enableColumnsChk.value);
        };

        enableRowsChk.onClick = function () {
            setSectionEnabled(rowsControls, enableRowsChk.value);
        };

        matchTopBtn.onClick = function () {
            var topValue = ensurePxString(topField.input.text, 40, 0);
            topField.input.text = topValue;
            rightField.input.text = topValue;
            bottomField.input.text = topValue;
            leftField.input.text = topValue;

            topField.input.notify("onChange");
            rightField.input.notify("onChange");
            bottomField.input.notify("onChange");
            leftField.input.notify("onChange");
        };

        createBtn.onClick = function () {
            var comp = getActiveComp();
            if (!comp) return;

            try {
                var settings = readSettings();

                app.beginUndoGroup("Create Grid Guides");
                createGridGuides(comp, settings);
                app.endUndoGroup();

            } catch (err) {
                try { app.endUndoGroup(); } catch (e) {}
                alert("Unable to create grid guides.\n\n" + err.message);
            }
        };

        clearBtn.onClick = function () {
            var comp = getActiveComp();
            if (!comp) return;

            try {
                app.beginUndoGroup("Clear Guides");
                clearAllGuides(comp);
                app.endUndoGroup();
            } catch (err) {
                try { app.endUndoGroup(); } catch (e) {}
                alert("Unable to clear guides.\n\n" + err.message);
            }
        };

        // -------------------------------------------------
        // Initialize
        // -------------------------------------------------

        columnsGutterField.input.text = ensurePxString(columnsGutterField.input.text, 20, 1);
        rowsGutterField.input.text = ensurePxString(rowsGutterField.input.text, 20, 1);
        columnsWidthField.input.text = ensurePxString(columnsWidthField.input.text, 0, 0);
        rowsHeightField.input.text = ensurePxString(rowsHeightField.input.text, 0, 0);

        topField.input.text = ensurePxString(topField.input.text, 40, 0);
        rightField.input.text = ensurePxString(rightField.input.text, 40, 0);
        bottomField.input.text = ensurePxString(bottomField.input.text, 40, 0);
        leftField.input.text = ensurePxString(leftField.input.text, 40, 0);

        setSectionEnabled(columnsControls, enableColumnsChk.value);
        setSectionEnabled(rowsControls, enableRowsChk.value);

        pal.layout.layout(true);
        pal.layout.resize();
        pal.onResizing = pal.onResize = function () {
            this.layout.resize();
        };

        return pal;
    }

    var myPal = buildUI(thisObj);

    if (myPal instanceof Window) {
        myPal.center();
        myPal.show();
    }

})(this);