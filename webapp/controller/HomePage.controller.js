sap.ui.define([
    "sap/ui/core/mvc/Controller",
    "sap/ui/model/Filter",
    "sap/m/MessageToast",
    "sap/m/IllustratedMessage",
    "sap/m/IllustratedMessageType",
    "sap/viz/ui5/controls/VizFrame",
    "sap/viz/ui5/data/FlattenedDataset",
    "sap/viz/ui5/controls/common/feeds/FeedItem",
    "sap/viz/ui5/controls/Popover",
    "sap/m/VBox",
    "sap/m/HBox",
    "sap/m/OverflowToolbar",
    "sap/m/Button",
    "sap/m/Title",
    "sap/m/ToolbarSpacer",
    "sap/m/ActionSheet",
    "sap/m/Dialog",
    "sap/m/List",
    "sap/m/StandardListItem",
    "sap/ui/core/util/File"
], function (Controller, Filter, MessageToast, IllustratedMessage, IllustratedMessageType, VizFrame, FlattenedDataset, FeedItem, Popover, VBox, HBox, OverflowToolbar, Button, Title, ToolbarSpacer, ActionSheet, Dialog, List, StandardListItem, File) {
    "use strict";

    return Controller.extend("bilanciosostenibilita.bds.controller.HomePage", {

        _aCustomPalettes: {
            "eco_nature": ["#b5d99c", "#e3f0d1", "#5d4037", "#d7bead", "#81c784"], 
            "pastel_dream": ["#b2ebf2", "#ffe0b2", "#f8bbd0", "#b2dfdb", "#e1bee7"], 
            "vivid_pop": ["#ff5252", "#69f0ae", "#00bcd4", "#ffc107", "#7c4dff"],    
            "dark_modern": ["#2c3e50", "#8e44ad", "#dcdde1", "#27ae60", "#f39c12"]  
        },

        _getText: function (sKey, aArgs) {
            var oBundle = this.getOwnerComponent().getModel("i18n").getResourceBundle();
            return oBundle.getText(sKey, aArgs);
        },

        _showNoDataMessage: function () {
            var oContainer = this.byId("graphsContainer");
            oContainer.removeAllItems();
            oContainer.addItem(new IllustratedMessage({
                visual: IllustratedMessageType.NoData,
                title: this._getText("noKpiSelectedTitle"),
                description: this._getText("noKpiSelectedDesc")
            }));
        },

        onSelectionChange: function (oEvent) {
            var oItem = oEvent.getParameter("listItem") || oEvent.getSource();
            var oCtx = oItem.getBindingContext("modelloSostenibilita");
            if (!oCtx) return;
            this.byId("fclBDS").setLayout(sap.f.LayoutType.TwoColumnsMidExpanded);
            this.byId("detailPage").setTitle(this._getText("analysisLabel", [oCtx.getProperty("Titolo")]));
            this.byId("detailPage").setBindingContext(oCtx, "modelloSostenibilita");
            var oKpiList = this.byId("kpiSelector");
            oKpiList.removeSelections(true);
            oKpiList.getBinding("items").filter([new Filter("CapitoloCodice", "EQ", oCtx.getProperty("Codice"))]);
            this._showNoDataMessage();
        },

        onKpiSelectionChange: function () {
            var aSelectedItems = this.byId("kpiSelector").getSelectedItems();
            var oContainer = this.byId("graphsContainer");
            oContainer.removeAllItems();
            if (aSelectedItems.length === 0) {
                this._showNoDataMessage();
                return;
            }
            aSelectedItems.forEach(function (oItem) {
                var oKpiCtx = oItem.getBindingContext("modelloKPI");
                oContainer.addItem(this._createVizFrameCard(oKpiCtx, "column"));
            }.bind(this));
        },

        _createVizFrameCard: function (oKpiCtx, sType) {
            var sKpiCodice = oKpiCtx.getProperty("KpiCodice");
            var sTitolo = oKpiCtx.getProperty("Titolo");
            
            var sDimName = "Categoria", sDimValue = "{modelloDatiPerformance>Fascia}";
            if (sKpiCodice === "GEN_DIST") { sDimName = "Genere"; sDimValue = "{modelloDatiPerformance>Genere}"; }
            if (sKpiCodice === "TOT_DIP") { sDimName = "Anno"; sDimValue = "{modelloDatiPerformance>Anno}"; }

            var aDati = this.getView().getModel("modelloDatiPerformance").getProperty("/DatiJson");
            var oPrimoDato = aDati.find(function(d) { return d.KpiCodice === sKpiCodice; });
            var sUM = oPrimoDato ? oPrimoDato.UM : "";

            var oVizFrame = new VizFrame({
                vizType: sType,
                width: "100%", height: "300px",
                uiConfig: { applicationSet: "fiori" }
            });

            oVizFrame.setVizProperties({
                title: { visible: false },
                plotArea: { 
                    dataLabel: { visible: true, style: { fontWeight: "bold" } },
                    colorPalette: this._aCustomPalettes.eco_nature,
                    gap: { barSpacing: 0.3 } 
                },
                valueAxis: { title: { visible: true, text: sUM } },
                categoryAxis: { title: { visible: true, text: sDimName } },
                legend: { visible: true, layout: { position: "bottom" } }
            });

            var oDataset = new FlattenedDataset({
                dimensions: [{ name: sDimName, value: sDimValue }],
                measures: [{ name: "Valore", value: "{modelloDatiPerformance>Valore}" }],
                data: {
                    path: "modelloDatiPerformance>/DatiJson",
                    filters: [new Filter("KpiCodice", "EQ", sKpiCodice)]
                }
            });
            
            oVizFrame.setDataset(oDataset);
            oVizFrame.setModel(this.getView().getModel("modelloDatiPerformance"), "modelloDatiPerformance");

            var fnUpdateFeeds = function(sTargetType) {
                oVizFrame.removeAllFeeds();
                var bIsPie = (sTargetType === "pie" || sTargetType === "donut");
                if (bIsPie) {
                    oVizFrame.addFeed(new FeedItem({ uid: "size", type: "Measure", values: ["Valore"] }));
                    oVizFrame.addFeed(new FeedItem({ uid: "color", type: "Dimension", values: [sDimName] }));
                } else {
                    oVizFrame.addFeed(new FeedItem({ uid: "valueAxis", type: "Measure", values: ["Valore"] }));
                    oVizFrame.addFeed(new FeedItem({ uid: "categoryAxis", type: "Dimension", values: [sDimName] }));
                    oVizFrame.addFeed(new FeedItem({ uid: "color", type: "Dimension", values: [sDimName] }));
                }
            };
            fnUpdateFeeds(sType);

            var oPopover = new Popover();
            oPopover.connect(oVizFrame.getVizUid());

            var oSettingsBtn = new Button({
                icon: "sap-icon://settings",
                type: "Transparent",
                press: function (oEvent) {
                    var oTarget = oEvent.getSource();
                    new ActionSheet({
                        title: "Opzioni " + sTitolo,
                        buttons: [
                            new Button({ text: "Istogramma", icon: "sap-icon://bar-chart", press: function() { oVizFrame.setVizType("column"); fnUpdateFeeds("column"); }}),
                            new Button({ text: "Torta", icon: "sap-icon://pie-chart", press: function() { oVizFrame.setVizType("pie"); fnUpdateFeeds("pie"); }}),
                            new Button({ text: "Palette Colori", icon: "sap-icon://palette", press: function() { this._openColorDialog(oVizFrame); }.bind(this) }),
                            new Button({ text: "Scarica Singolo", icon: "sap-icon://download", press: function() { 
                                oVizFrame.setVizProperties({ title: { visible: true, text: sTitolo } });
                                File.save(oVizFrame.exportToSVGString(), sTitolo, "svg", "image/svg+xml");
                                oVizFrame.setVizProperties({ title: { visible: false } });
                            }})
                        ]
                    }).openBy(oTarget);
                }.bind(this)
            });

            return new VBox({
                width: "48%", minWidth: "320px",
                items: [
                    new OverflowToolbar({ content: [new Title({ text: sTitolo }), new ToolbarSpacer(), oSettingsBtn] }),
                    oVizFrame
                ],
                class: "sapUiCard sapUiMediumMarginBottom sapUiContentPadding"
            });
        },

        onDownloadAllCharts: function () {
            var oContainer = this.byId("graphsContainer");
            var aItems = oContainer.getItems();
            
            // Filtriamo solo i VBox che contengono i grafici
            var aCardBoxes = aItems.filter(function(oI) { 
                return oI instanceof VBox && oI.getItems()[1] instanceof VizFrame; 
            });

            if (aCardBoxes.length === 0) { 
                MessageToast.show("Nessun grafico da esportare"); 
                return; 
            }

            var canvas = document.createElement('canvas');
            var ctx = canvas.getContext('2d');
            var iCol = 2, iW = 600, iH = 400;
            canvas.width = iW * iCol;
            canvas.height = iH * Math.ceil(aCardBoxes.length / iCol);
            ctx.fillStyle = "white"; 
            ctx.fillRect(0, 0, canvas.width, canvas.height);

            var iLoaded = 0;
            aCardBoxes.forEach(function(oCard, i) {
                var oTitleControl = oCard.getItems()[0].getContent()[0]; // Recupera il Title dalla toolbar
                var sTitoloReale = oTitleControl.getText();
                var oVizFrame = oCard.getItems()[1];

                // Applichiamo temporaneamente il titolo al grafico per l'esportazione
                oVizFrame.setVizProperties({ title: { visible: true, text: sTitoloReale } });
                var sSvg = oVizFrame.exportToSVGString({ width: iW - 40, height: iH - 40 });
                oVizFrame.setVizProperties({ title: { visible: false } }); // Lo nascondiamo di nuovo subito dopo

                var img = new Image();
                var svgData = btoa(unescape(encodeURIComponent(sSvg)));
                img.src = 'data:image/svg+xml;base64,' + svgData;

                img.onload = function() {
                    var x = (i % iCol) * iW + 20;
                    var y = Math.floor(i / iCol) * iH + 20;
                    ctx.drawImage(img, x, y);
                    if (++iLoaded === aCardBoxes.length) {
                        canvas.toBlob(function(blob) {
                            File.save(blob, "Report_Completo_Sostenibilita", "png", "image/png");
                        }, 'image/png');
                    }
                };
            });
        },

        onSearch: function (oE) { this.byId("listCapitoli").getBinding("items").filter(oE.getParameter("newValue") ? [new Filter("Titolo", "Contains", oE.getParameter("newValue"))] : []); },
        onSelectAllKpi: function () { var oL = this.byId("kpiSelector"); oL.getItems().forEach(function (i) { oL.setSelectedItem(i, true); }); this.onKpiSelectionChange(); },
        onDeselectAllKpi: function () { this.byId("kpiSelector").removeSelections(true); this._showNoDataMessage(); },
        onCloseDetail: function () { this.byId("fclBDS").setLayout(sap.f.LayoutType.OneColumn); this.byId("listCapitoli").removeSelections(true); },
        _openColorDialog: function (oVizFrame) {
            var oList = new List({
                mode: "SingleSelectMaster",
                selectionChange: function (oEvent) {
                    var sKey = oEvent.getParameter("listItem").getCustomData()[0].getValue();
                    oVizFrame.setVizProperties({ plotArea: { colorPalette: this._aCustomPalettes[sKey] } });
                    oDialog.close();
                }.bind(this),
                items: [
                    new StandardListItem({ title: "Natura" }).addCustomData(new sap.ui.core.CustomData({ key: "k", value: "eco_nature" })),
                    new StandardListItem({ title: "Pastello" }).addCustomData(new sap.ui.core.CustomData({ key: "k", value: "pastel_dream" })),
                    new StandardListItem({ title: "Vivido" }).addCustomData(new sap.ui.core.CustomData({ key: "k", value: "vivid_pop" })),
                    new StandardListItem({ title: "Moderno Dark" }).addCustomData(new sap.ui.core.CustomData({ key: "k", value: "dark_modern" }))
                ]
            });
            var oDialog = new Dialog({ title: "Palette Colori", content: [oList], beginButton: new Button({ text: "Chiudi", press: function () { oDialog.close(); } }) });
            oDialog.open();
        }
    });
});