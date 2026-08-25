sap.ui.define([
    "sap/ui/core/mvc/Controller",
    "sap/ui/model/json/JSONModel",
    "sap/ui/model/Filter",
    "sap/m/MessageBox",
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
], function (Controller, JSONModel, Filter, MessageBox, MessageToast, IllustratedMessage, IllustratedMessageType, VizFrame, FlattenedDataset, FeedItem, Popover, VBox, HBox, OverflowToolbar, Button, Title, ToolbarSpacer, ActionSheet, Dialog, List, StandardListItem, File) {
    "use strict";

    return Controller.extend("bilanciosostenibilita.bds.controller.HomePage", {

        _aCustomPalettes: {
            "eco_nature": ["#b5d99c", "#e3f0d1", "#5d4037", "#d7bead", "#81c784"], 
            "pastel_dream": ["#b2ebf2", "#ffe0b2", "#f8bbd0", "#b2dfdb", "#e1bee7"], 
            "vivid_pop": ["#ff5252", "#69f0ae", "#00bcd4", "#ffc107", "#7c4dff"],     
            "dark_modern": ["#2c3e50", "#8e44ad", "#dcdde1", "#27ae60", "#f39c12"]  
        },

        onInit: function () {
            // Inizializzazione dei modelli JSON locali vuoti usati dalle viste e dai grafici
            this.getView().setModel(new JSONModel([]), "modelloSostenibilita");
            this.getView().setModel(new JSONModel([]), "modelloKPI");
            this.getView().setModel(new JSONModel({ DatiJson: [] }), "modelloDatiPerformance");

            // Avvio del caricamento dati
            this._loadInitialData();
        },

        /**
         * Carica i dati dal backend OData SAP (o in Fallback da JSON locali se la chiamata OData dà 404)
         * @private
         */
        _loadInitialData: function () {
            var oView = this.getView();
            oView.setBusy(true);

            oView.getModel("modelloSostenibilita").setData([]);
    oView.getModel("modelloKPI").setData([]);
    oView.getModel("modelloDatiPerformance").setData({ DatiJson: [] });

            // Mappatura tra gli EntitySet OData e i file JSON locali per eventuale fallback in caso di 404
            Promise.all([
                this._fetchODataData("/CapitoliSet", "modelloSostenibilita", "model/mockdata/Capitoli.json"),
                this._fetchODataData("/ListaKPISet", "modelloKPI", "model/mockdata/KPI.json"),
                this._fetchODataData("/DatiSet", null, "model/mockdata/Dati.json")
            ]).then(function (aResults) {
                // aResults[2] contiene i dati per DatiSet
                var oDatiModel = oView.getModel("modelloDatiPerformance");
                if (oDatiModel) {
                    oDatiModel.setData({ DatiJson: aResults[2] || [] });
                }
            }.bind(this)).catch(function (oError) {
                console.error("Errore critico durante il recupero dei dati:", oError);
                MessageBox.error("Errore durante il caricamento dei dati. Verificare le connessioni di rete.");
            }).finally(function () {
                // Sblocca SEMPRE la vista
                oView.setBusy(false);
            });
        },

        /**
         * Legge da OData V2 con fallback automatico su file JSON locale se la richiesta fallisce (es. Errore 404)
         * 
         * @param {string} sEntitySet - Es. "/CapitoliSet"
         * @param {string} [sLocalModelName] - Nome del JSONModel locale della vista
         * @param {string} [sFallbackJsonPath] - Percorso relativo del JSON di riserva (es. "model/mockdata/Capitoli.json")
         * @returns {Promise<Array>}
         * @private
         */
        _fetchODataData: function (sEntitySet, sLocalModelName, sFallbackJsonPath) {
            var oView = this.getView();
            var oODataModel = this.getOwnerComponent().getModel("sgiOData");

            return new Promise(function (resolve, reject) {

                // Helper per gestire il caricamento dal file JSON di fallback locale
                var fnLoadFallback = function (sReason) {
                    if (!sFallbackJsonPath) {
                        MessageBox.error("Chiamata fallita per " + sEntitySet + " (" + sReason + ") e nessun file locale specificato.");
                        return reject(sReason);
                    }

                    console.warn("Chiamata OData a " + sEntitySet + " fallita (404/Errore). Caricamento dal file JSON di fallback: " + sFallbackJsonPath);

                    var oFallbackModel = new JSONModel();
                    oFallbackModel.loadData(sap.ui.require.toUrl("bilanciosostenibilita/bds/") + sFallbackJsonPath)
                        .then(function () {
                            var aData = oFallbackModel.getData();
                            // Gestione sia se il JSON ha direttamente la struttura array, sia se è incapsulato in "results" o altro
                            var aResults = Array.isArray(aData) ? aData : (aData.results || aData.DatiJson || []);

                            if (sLocalModelName) {
                                var oLocalModel = oView.getModel(sLocalModelName);
                                if (!oLocalModel) {
                                    oLocalModel = new JSONModel();
                                    oView.setModel(oLocalModel, sLocalModelName);
                                }
                                oLocalModel.setData(aResults);
                            }
                            resolve(aResults);
                        })
                        .catch(function (oErr) {
                            console.error("Fallito anche il caricamento del file JSON di riserva:", oErr);
                            reject(oErr);
                        });
                };

                // Se il modello OData non è presente nel Component.js, passa direttamente al fallback
                if (!oODataModel) {
                    return fnLoadFallback("Modello OData 'sgiOData' assente");
                }

                // Timeout per verificare che i metadata si carichino
                var oMetadataPromise = oODataModel.metadataLoaded();
                var oTimeoutPromise = new Promise(function (_, rejectTimeout) {
                    setTimeout(function () { rejectTimeout("Metadata Timeout"); }, 5000);
                });

                Promise.race([oMetadataPromise, oTimeoutPromise]).then(function () {


            
            console.log("Servizio OData Base URL:", oODataModel.sServiceUrl);
            console.log("EntitySet richiesto:", sEntitySet);
            console.log("URI Finale Calcolato:", oODataModel.sServiceUrl + sEntitySet); 

                    // Se i Metadata rispondono correttamente, esegui la read dell'EntitySet
                    oODataModel.read(sEntitySet, {
                        success: function (oData) {
                            var aResults = (oData && oData.results) ? oData.results : [];

                            if (sLocalModelName) {
                                var oLocalModel = oView.getModel(sLocalModelName);
                                if (!oLocalModel) {
                                    oLocalModel = new JSONModel();
                                    oView.setModel(oLocalModel, sLocalModelName);
                                }
                                oLocalModel.setData(aResults);
                            }
                            resolve(aResults);
                        },
                        error: function (oError) {

                            fnLoadFallback("HTTP Status: " + (oError.statusCode || oError.statusText || "404"));
                        }
                    });
                }).catch(function (sErrorReason) {
                    fnLoadFallback(sErrorReason);

                });

            }.bind(this));
        },

        _getText: function (sKey, aArgs) {
            var oBundle = this.getOwnerComponent().getModel("i18n").getResourceBundle();
            return oBundle ? oBundle.getText(sKey, aArgs) : sKey;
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

            debugger;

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
            
            var aDati = this.getView().getModel("modelloDatiPerformance").getProperty("/DatiJson") || [];
            var aDatiFiltrati = aDati.filter(function(d) { return d.KpiCodice === sKpiCodice; });
            
            var oPrimoDato = aDatiFiltrati[0];
            var sUM = oPrimoDato ? oPrimoDato.UM : "";
            var sDimLabel = oPrimoDato ? oPrimoDato.Etichetta : "Dato";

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
                categoryAxis: { title: { visible: true, text: sDimLabel } },
                legend: { visible: true, layout: { position: "bottom" } }
            });

            var oDataset = new FlattenedDataset({
                dimensions: [{ name: sDimLabel, value: "{modelloDatiPerformance>Dato}" }],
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
                    oVizFrame.addFeed(new FeedItem({ uid: "color", type: "Dimension", values: [sDimLabel] }));
                } else {
                    oVizFrame.addFeed(new FeedItem({ uid: "valueAxis", type: "Measure", values: ["Valore"] }));
                    oVizFrame.addFeed(new FeedItem({ uid: "categoryAxis", type: "Dimension", values: [sDimLabel] }));
                    oVizFrame.addFeed(new FeedItem({ uid: "color", type: "Dimension", values: [sDimLabel] }));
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
                var oTitleControl = oCard.getItems()[0].getContent()[0]; 
                var sTitoloReale = oTitleControl.getText();
                var oVizFrame = oCard.getItems()[1];

                oVizFrame.setVizProperties({ title: { visible: true, text: sTitoloReale } });
                var sSvg = oVizFrame.exportToSVGString({ width: iW - 40, height: iH - 40 });
                oVizFrame.setVizProperties({ title: { visible: false } });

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

        onSearch: function (oE) { 
            this.byId("listCapitoli").getBinding("items").filter(oE.getParameter("newValue") ? [new Filter("Titolo", "Contains", oE.getParameter("newValue"))] : []); 
        },

        onSelectAllKpi: function () { 
            var oL = this.byId("kpiSelector"); 
            oL.getItems().forEach(function (i) { oL.setSelectedItem(i, true); }); 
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
            var oDialog = new Dialog({ 
                title: "Palette Colori", 
                content: [oList], 
                beginButton: new Button({ 
                    text: "Chiudi", 
                    press: function () { oDialog.close(); } 
                }) 
            });
            oDialog.open();
        }
    });
});