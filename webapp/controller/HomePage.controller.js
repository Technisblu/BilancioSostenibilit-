sap.ui.define([
    "sap/ui/core/mvc/Controller",
    "sap/ui/model/Filter",
    "sap/ui/model/FilterOperator",
    "sap/m/MessageToast",
    "sap/m/GenericTile",
    "sap/m/TileContent",
    "sap/m/ImageContent",
    "sap/m/IllustratedMessage",
    "sap/m/IllustratedMessageType"
], function (Controller, Filter, FilterOperator, MessageToast, GenericTile, TileContent, ImageContent, IllustratedMessage, IllustratedMessageType) {
    "use strict";

    return Controller.extend("bilanciosostenibilita.bds.controller.HomePage", {

        // ============================================================
        // UTILITY METHODS
        // ============================================================

        _getText: function (sKey, aArgs) {
            var oBundle = this.getOwnerComponent().getModel("i18n").getResourceBundle();
            return oBundle.getText(sKey, aArgs);
        },

        /**
         * Mostra il messaggio illustrato quando non ci sono KPI selezionati
         */
        _showNoDataMessage: function () {
            var oContainer = this.byId("graphsContainer");
            oContainer.removeAllItems();
            oContainer.addItem(new IllustratedMessage({
                visual: IllustratedMessageType.NoData,
                title: this._getText("noKpiSelectedTitle"),
                description: this._getText("noKpiSelectedDesc")
            }));
        },

        // ============================================================
        // EVENT HANDLERS - MASTER PAGE
        // ============================================================

        onSearch: function (oEvent) {
            var sQuery = oEvent.getParameter("newValue");
            var aFilters = [];
            if (sQuery && sQuery.length > 0) {
                aFilters.push(new Filter("Titolo", FilterOperator.Contains, sQuery));
            }
            var oList = this.byId("listCapitoli");
            var oBinding = oList.getBinding("items");
            if (oBinding) {
                oBinding.filter(aFilters);
            }
        },

        onSelectionChange: function (oEvent) {
            var oItem = oEvent.getParameter("listItem") || oEvent.getSource();
            var oCtx = oItem.getBindingContext("modelloSostenibilita");
            
            if (!oCtx) { return; }

            var sCodiceCapitolo = oCtx.getProperty("Codice");
            var sTitolo = oCtx.getProperty("Titolo");
            
            this.byId("fclBDS").setLayout(sap.f.LayoutType.TwoColumnsMidExpanded);

            var oDetailPage = this.byId("detailPage");
            oDetailPage.setTitle(this._getText("analysisLabel", [sTitolo]));
            oDetailPage.setBindingContext(oCtx, "modelloSostenibilita");

            var oKpiList = this.byId("kpiSelector");
            if (oKpiList) {
                oKpiList.removeSelections(true); 
                var oBinding = oKpiList.getBinding("items");
                if (oBinding) {
                    var oFilter = new Filter("CapitoloCodice", FilterOperator.EQ, sCodiceCapitolo);
                    oBinding.filter([oFilter]);
                }
            }

            this._showNoDataMessage();
        },

        // ============================================================
        // EVENT HANDLERS - DETAIL PAGE (KPI SELECTION)
        // ============================================================

        onKpiSelectionChange: function (oEvent) {
            var oList = (oEvent.getSource && typeof oEvent.getSource === "function") ? oEvent.getSource() : oEvent;
            var aSelectedItems = oList.getSelectedItems();
            var oContainer = this.byId("graphsContainer");
            
            oContainer.removeAllItems();

            if (aSelectedItems.length === 0) {
                this._showNoDataMessage();
                if (oEvent.getParameter && oEvent.getParameter("selectAll") !== undefined) {
                    MessageToast.show(this._getText("msgSelectKpi"));
                }
                return;
            }

            aSelectedItems.forEach(function (oItem) {
                var oKpiCtx = oItem.getBindingContext("modelloKPI");
                if (oKpiCtx) {
                    var sKey = oKpiCtx.getProperty("KpiCodice");
                    var sText = oKpiCtx.getProperty("Titolo");

                    var oTile = new GenericTile({
                        header: sText,
                        subheader: this._getText("kpiCodeLabel", [sKey]),
                        className: "sapUiSmallMargin",
                        tileContent: [
                            new TileContent({
                                content: new ImageContent({ src: "sap-icon://line-chart" })
                            })
                        ]
                    });
                    oContainer.addItem(oTile);
                }
            }.bind(this));
        },

        onSelectAllKpi: function () {
            var oList = this.byId("kpiSelector");
            var aItems = oList.getItems();
            if (aItems.length === 0) return;

            aItems.forEach(function (oItem) {
                oList.setSelectedItem(oItem, true);
            });

            this.onKpiSelectionChange(oList);
        },

        onDeselectAllKpi: function () {
            var oList = this.byId("kpiSelector");
            oList.removeSelections(true);
            this._showNoDataMessage();
        },

        // ============================================================
        // GENERAL ACTIONS
        // ============================================================

        onCloseDetail: function () {
            this.byId("fclBDS").setLayout(sap.f.LayoutType.OneColumn);
            this.byId("listCapitoli").removeSelections(true);
            this.byId("graphsContainer").removeAllItems();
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