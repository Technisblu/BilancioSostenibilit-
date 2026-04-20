sap.ui.define([
    "sap/ui/core/mvc/Controller",
    "sap/ui/model/Filter",
    "sap/ui/model/FilterOperator",
    "sap/m/MessageToast",
    "sap/m/GenericTile",
    "sap/m/TileContent",
    "sap/m/ImageContent",
    "sap/m/Title"
], function (Controller, Filter, FilterOperator, MessageToast, GenericTile, TileContent, ImageContent, Title) {
    "use strict";

    return Controller.extend("bilanciosostenibilita.bds.controller.HomePage", {

        onSearch: function (oEvent) {
            var sQuery = oEvent.getParameter("newValue");
            var aFilters = [];
            if (sQuery && sQuery.length > 0) {
                aFilters.push(new Filter("Titolo", FilterOperator.Contains, sQuery));
            }
            var oList = this.byId("listCapitoli");
            var oBinding = oList.getBinding("items");
            oBinding.filter(aFilters);
        },

        onSelectionChange: function (oEvent) {
            var oItem = oEvent.getParameter("listItem") || oEvent.getSource();
            var oCtx = oItem.getBindingContext("modelloSostenibilita");
            if (!oCtx) { return; }

            var sTitolo = oCtx.getProperty("Titolo");
            var oFCL = this.byId("fclBDS");
            oFCL.setLayout(sap.f.LayoutType.TwoColumnsMidExpanded);

            var oDetailPage = this.byId("detailPage");
            oDetailPage.setTitle("Analisi: " + sTitolo);
            oDetailPage.setBindingContext(oCtx, "modelloSostenibilita");

            // Reset della selezione KPI e pulizia grafici ogni volta che cambio capitolo
            this.byId("kpiSelector").setSelectedKeys([]);
            this.byId("graphsContainer").removeAllItems();
        },

        /**
         * Scatta quando l'utente finisce di selezionare i KPI dal MultiComboBox
         */
        onKpiSelectionChange: function (oEvent) {
            var aSelectedItems = oEvent.getParameter("selectedItems");
            var oContainer = this.byId("graphsContainer");
            
            // Puliamo i grafici precedenti
            oContainer.removeAllItems();

            aSelectedItems.forEach(function (oItem) {
                var sKey = oItem.getKey();
                var sText = oItem.getText();

                // Creiamo un elemento grafico "placeholder" per ogni KPI scelto
                // In futuro qui inseriremo il sap.viz.ui5.controls.VizFrame
                var oTile = new GenericTile({
                    header: sText,
                    subheader: "Dati in tempo reale",
                    class: "sapUiSmallMargin",
                    tileContent: [
                        new TileContent({
                            content: new ImageContent({ src: "sap-icon://line-chart" })
                        })
                    ]
                });

                oContainer.addItem(oTile);
            });

            if (aSelectedItems.length === 0) {
                MessageToast.show("Seleziona almeno un KPI per visualizzare i grafici");
            }
        },

        onCloseDetail: function () {
            var oFCL = this.byId("fclBDS");
            oFCL.setLayout(sap.f.LayoutType.OneColumn);
            var oList = this.byId("listCapitoli");
            oList.removeSelections(true);
            this.byId("graphsContainer").removeAllItems();
        },

        onOpenLink: function () {
            var oCtx = this.byId("detailPage").getBindingContext("modelloSostenibilita");
            if (oCtx) {
                var sUrl = oCtx.getProperty("LinkDoc");
                if (sUrl) { window.open(sUrl, "_blank"); }
            } else {
                MessageToast.show("Seleziona un capitolo");
            }
        }
    });
});