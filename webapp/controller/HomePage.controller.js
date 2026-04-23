sap.ui.define([
    "sap/ui/core/mvc/Controller",
    "sap/ui/model/Filter",
    "sap/ui/model/FilterOperator",
    "sap/m/MessageToast",
    "sap/m/IllustratedMessage",
    "sap/m/IllustratedMessageType",
    "sap/viz/ui5/controls/VizFrame",
    "sap/viz/ui5/data/FlattenedDataset",
    "sap/viz/ui5/controls/common/feeds/FeedItem",
    "sap/m/VBox",
    "sap/m/OverflowToolbar",
    "sap/m/Button",
    "sap/m/Title",
    "sap/m/ToolbarSpacer",
    "sap/m/ActionSheet"
], function (Controller, Filter, FilterOperator, MessageToast, IllustratedMessage, IllustratedMessageType, VizFrame, FlattenedDataset, FeedItem, VBox, OverflowToolbar, Button, Title, ToolbarSpacer, ActionSheet) {
    "use strict";

    return Controller.extend("bilanciosostenibilita.bds.controller.HomePage", {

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
                // Tipo predefinito all'avvio: column
                oContainer.addItem(this._createVizFrameCard(oKpiCtx, "column"));
            }.bind(this));
        },

        _createVizFrameCard: function (oKpiCtx, sType) {
            var sKpiCodice = oKpiCtx.getProperty("KpiCodice");
            var sTitolo = oKpiCtx.getProperty("Titolo");
            
            // 1. Mapping Dimensioni
            var sDimName = "Categoria", sDimValue = "{modelloDatiPerformance>Fascia}";
            if (sKpiCodice === "GEN_DIST") sDimValue = "{modelloDatiPerformance>Genere}";
            if (sKpiCodice === "TOT_DIP") sDimValue = "{modelloDatiPerformance>Anno}";

            // 2. VizFrame
            var oVizFrame = new VizFrame({
                vizType: sType,
                width: "100%", height: "300px",
                uiConfig: { applicationSet: "fiori" },
                vizProperties: {
                    title: { text: sTitolo, visible: false },
                    plotArea: { dataLabel: { visible: true } },
                    legend: { visible: true }
                }
            });

            // 3. Dataset
            var oDataset = new FlattenedDataset({
                dimensions: [{ name: sDimName, value: sDimValue }],
                measures: [{ name: "Valore", value: "{modelloDatiPerformance>Valore}" }],
                data: {
                    path: "modelloDatiPerformance>/DatiJson",
                    filters: [new Filter("KpiCodice", "EQ", sKpiCodice)]
                }
            });
            oVizFrame.setDataset(oDataset);
            oVizFrame.setModel(this.getOwnerComponent().getModel("modelloDatiPerformance"), "modelloDatiPerformance");

            // 4. Feed Helper
            var fnUpdateFeeds = function(sTargetType) {
                oVizFrame.removeAllFeeds();
                var bIsPie = (sTargetType === "pie" || sTargetType === "donut");
                oVizFrame.addFeed(new FeedItem({ uid: bIsPie ? "size" : "valueAxis", type: "Measure", values: ["Valore"] }));
                oVizFrame.addFeed(new FeedItem({ uid: bIsPie ? "color" : "categoryAxis", type: "Dimension", values: [sDimName] }));
            };
            fnUpdateFeeds(sType);

            // 5. Bottone Impostazioni Card
            var oSettingsBtn = new Button({
                icon: "sap-icon://settings",
                type: "Transparent",
                press: function (oEvent) {
                    var oTarget = oEvent.getSource();
                    new ActionSheet({
                        title: "Opzioni Grafico",
                        buttons: [
                            new Button({ text: "Istogramma", icon: "sap-icon://bar-chart", press: function() { oVizFrame.setVizType("column"); fnUpdateFeeds("column"); }}),
                            new Button({ text: "Linee", icon: "sap-icon://line-chart", press: function() { oVizFrame.setVizType("line"); fnUpdateFeeds("line"); }}),
                            new Button({ text: "Torta", icon: "sap-icon://pie-chart", press: function() { oVizFrame.setVizType("pie"); fnUpdateFeeds("pie"); }}),
                            new Button({ text: "Toggle Legenda", icon: "sap-icon://legend", press: function() {
                                var bVis = oVizFrame.getVizProperties().legend.visible;
                                oVizFrame.setVizProperties({ legend: { visible: !bVis } });
                            }})
                        ]
                    }).openBy(oTarget);
                }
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

        onSearch: function (oEvent) {
            var sQuery = oEvent.getParameter("newValue");
            this.byId("listCapitoli").getBinding("items").filter(sQuery ? [new Filter("Titolo", "Contains", sQuery)] : []);
        },

        onSelectAllKpi: function () {
            var oList = this.byId("kpiSelector");
            oList.getItems().forEach(function (oItem) { oList.setSelectedItem(oItem, true); });
            this.onKpiSelectionChange();
        },

        onDeselectAllKpi: function () {
            this.byId("kpiSelector").removeSelections(true);
            this._showNoDataMessage();
        },

        onCloseDetail: function () {
            this.byId("fclBDS").setLayout(sap.f.LayoutType.OneColumn);
            this.byId("listCapitoli").removeSelections(true);
        },

        onOpenLink: function () {
            var oCtx = this.byId("detailPage").getBindingContext("modelloSostenibilita");
            if (oCtx && oCtx.getProperty("LinkDoc")) {
                window.open(oCtx.getProperty("LinkDoc"), "_blank");
            } else {
                MessageToast.show(this._getText("msgSelectChapter"));
            }
        }
    });
});