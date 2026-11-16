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
    "sap/ui/core/util/File",
    "sap/ui/model/FilterOperator",
    "sap/ui/core/Fragment",          
    "sap/ui/export/Spreadsheet",   
    "sap/m/Column",                
    "sap/m/Text",                  
    "sap/m/ColumnListItem",
    "sap/m/Label",
    "sap/m/Input",
    "sap/m/Select",
    "sap/m/DateRangeSelection",
    "sap/ui/core/Item",
    "sap/m/MultiInput",
    "sap/m/Token",
    "sap/m/SearchField",
    "sap/m/Toolbar",
    "sap/ui/unified/DateTypeRange"
], function (
    Controller,
    JSONModel,
    Filter,
    MessageBox,
    MessageToast,
    IllustratedMessage,
    IllustratedMessageType,
    VizFrame,
    FlattenedDataset,
    FeedItem,
    Popover,
    VBox,
    HBox,
    OverflowToolbar,
    Button,
    Title,
    ToolbarSpacer,
    ActionSheet,
    Dialog,
    List,
    StandardListItem,
    File,
    FilterOperator,
    Fragment,          
    Spreadsheet,       
    Column,            
    Text,              
    ColumnListItem,
    Label,
    Input,
    Select,
    DateRangeSelection,
    Item,
    MultiInput,
    Token,
    SearchField,
    Toolbar,
    DateTypeRange
) {
    "use strict";

    return Controller.extend("bilanciosostenibilita.bds.controller.HomePage", {

        _aCustomPalettes: {
            "eco_nature": [
                "#2D5A27", "#E2B842", "#556B2F", "#F3D368", "#8B5A2B",
                "#8F9E35", "#D4AF37", "#3B4D21", "#C7A75C", "#6B8E23"
            ],
            "technis_blu": [
                "#1B365D", "#F2B831", "#2072B8", "#F7C95C", "#546E7A",
                "#F57C00", "#5C9CE6", "#FFD54F", "#34495E", "#FFE082"
            ],
            "executive": [
                "#1F77B4", "#FF7F0E", "#2CA02C", "#D62728", "#9467BD",
                "#AEC7E8", "#FFBB78", "#98DF8A", "#FF9896", "#C5B0D5"
            ],
            "sunset_contrast": [
                "#5B2C6F", "#008080", "#D35400", "#76D7C4", "#B03A2E",
                "#117A65", "#F4D03F", "#884EA0", "#1F618D", "#E67E22"
            ]
        },

        onInit: function () {
            this.getView().setModel(new JSONModel([]), "modelloSostenibilita");
            this.getView().setModel(new JSONModel([]), "modelloKPI");
            this.getView().setModel(new JSONModel({ DatiJson: [] }), "modelloDatiPerformance");
            this.getView().setModel(new JSONModel([]), "modelloDatiSe16");

            this._loadInitialData();
        },

        onOpenDocLink: function (oEvent) {
            if (oEvent && typeof oEvent.stopPropagation === "function") {
                oEvent.stopPropagation();
            }

            var oButton = oEvent.getSource();
            var oCtx = oButton.getBindingContext("modelloSostenibilita");

            if (oCtx) {
                var sLink = oCtx.getProperty("Link");
                if (sLink) {
                    sap.m.URLHelper.redirect(sLink, true);
                } else {
                    MessageToast.show("Nessun link di documentazione disponibile.");
                }
            }
        },

        _loadInitialData: function () {
            var oView = this.getView();
            oView.setBusy(true);

            oView.getModel("modelloSostenibilita").setData([]);
            oView.getModel("modelloKPI").setData([]);
            oView.getModel("modelloDatiPerformance").setData({ DatiJson: [] });

            Promise.all([
                this._fetchODataData("/CapitoliSet", "modelloSostenibilita", "model/mockdata/Capitoli.json"),
                this._fetchODataData("/ListaKPISet", "modelloKPI", "model/mockdata/KPI.json")
            ]).catch(function (oError) {
                console.error("Errore critico durante il recupero dei dati:", oError);
                MessageBox.error("Errore durante il caricamento dei dati. Verificare le connessioni di rete.");
            }).finally(function () {
                oView.setBusy(false);
            });
        },

        _fetchODataData: function (sEntitySet, sLocalModelName, sFallbackJsonPath, aFilters) {
            var oView = this.getView();
            var oODataModel = this.getOwnerComponent().getModel("sgiOData");

            return new Promise(function (resolve, reject) {

                var fnLoadFallback = function (sReason) {
                    if (!sFallbackJsonPath) {
                        MessageBox.error("Chiamata fallita per " + sEntitySet + " (" + sReason + ") e nessun file locale specificato.");
                        return reject(sReason);
                    }

                    console.warn("Chiamata OData a " + sEntitySet + " fallita (" + sReason + "). Caricamento dal file JSON di fallback: " + sFallbackJsonPath);

                    var oFallbackModel = new JSONModel();
                    oFallbackModel.loadData(sap.ui.require.toUrl("bilanciosostenibilita/bds/") + sFallbackJsonPath)
                        .then(function () {
                            var aData = oFallbackModel.getData();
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

                if (!oODataModel) {
                    return fnLoadFallback("Modello OData 'sgiOData' assente");
                }

                var oMetadataPromise = oODataModel.metadataLoaded();
                var oTimeoutPromise = new Promise(function (_, rejectTimeout) {
                    setTimeout(function () { rejectTimeout("Metadata Timeout"); }, 5000);
                });

                Promise.race([oMetadataPromise, oTimeoutPromise]).then(function () {

                    var oReadOptions = {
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
                    };

                    if (aFilters && aFilters.length > 0) {
                        oReadOptions.filters = aFilters;
                    }

                    oODataModel.read(sEntitySet, oReadOptions);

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
            var oItem = oEvent.getParameter("listItem") || oEvent.getSource();
            var oCtx = oItem.getBindingContext("modelloSostenibilita");
            if (!oCtx) return;

            var vCodice = oCtx.getProperty("Codice");
            var sCapitoloCodice = vCodice !== undefined && vCodice !== null ? String(vCodice).trim() : "";

            this.byId("fclBDS").setLayout(sap.f.LayoutType.TwoColumnsMidExpanded);
            this.byId("detailPage").setTitle(this._getText("analysisLabel", [oCtx.getProperty("Titolo")]));
            this.byId("detailPage").setBindingContext(oCtx, "modelloSostenibilita");
            
            var oKpiPanel = this.byId("kpiPanel");
            if (oKpiPanel) {
                oKpiPanel.setExpanded(true);
            }

            var oKpiList = this.byId("kpiSelector");
            oKpiList.removeSelections(true);

            var oBinding = oKpiList.getBinding("items");
            if (oBinding) {
                if (sCapitoloCodice) {
                    oBinding.filter([
                        new Filter("Codice", FilterOperator.EQ, sCapitoloCodice)
                    ]);
                } else {
                    oBinding.filter([]);
                }
            }

            this.getView().getModel("modelloDatiPerformance").setData({ DatiJson: [] });
            this._showNoDataMessage();

            if (sCapitoloCodice) {
                var oView = this.getView();
                oView.setBusy(true);

                var aFilters = [new Filter("Codice", FilterOperator.EQ, sCapitoloCodice)];

                this._fetchODataData("/DatiSet", null, "model/mockdata/Dati.json", aFilters)
                    .then(function (aDati) {
                        oView.getModel("modelloDatiPerformance").setData({ DatiJson: aDati });
                    })
                    .catch(function (oError) {
                        console.error("Errore recupero anticipato dati:", oError);
                    })
                    .finally(function () {
                        oView.setBusy(false);
                    });
            }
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
                var sTipoGraficoRaw = oKpiCtx.getProperty("Tipografico") || "";
                var sTipoGrafico = String(sTipoGraficoRaw).trim().toLowerCase();

                var sVizType = (sTipoGrafico === "pie") ? "pie" : "stacked_column";

                oContainer.addItem(this._createVizFrameCard(oKpiCtx, sVizType));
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

            var sRealVizType = (sType === "column" || sType === "line") ? "stacked_column" : sType;

            var oVizFrame = new VizFrame({
                vizType: sRealVizType,
                width: "100%", height: "300px",
                uiConfig: { applicationSet: "fiori" }
            });

            oVizFrame.setVizProperties({
                title: { visible: false },
                interaction: { noninteractiveMode: false },
                plotArea: { 
                    dataLabel: { 
                        visible: true, 
                        style: { fontWeight: "bold" },
                        hideOverlapLabel: true,
                        type: "value_percentage"
                    },
                    colorPalette: this._aCustomPalettes.technis_blu,
                    drawingEffect: "glossy"
                },
                valueAxis: { 
                    title: { visible: true, text: sUM },
                    label: { formatString: "#,##0" }
                },
                categoryAxis: { title: { visible: true, text: sDimLabel } },
                legend: { 
                    visible: true, 
                    layout: { position: "bottom" },
                    isScrollable: true 
                }
            });

            var oDataset = new FlattenedDataset({
                dimensions: [{ name: sDimLabel, value: "{modelloDatiPerformance>Dato}" }],
                measures: [{ name: "Valore", value: "{modelloDatiPerformance>Valore}" }],
                data: {
                    path: "modelloDatiPerformance>/DatiJson",
                    filters: [new Filter("KpiCodice", FilterOperator.EQ, sKpiCodice)]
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
            fnUpdateFeeds(sRealVizType);

            var oPopover = new Popover();
            oPopover.connect(oVizFrame.getVizUid());

            var oSettingsBtn = new Button({
                icon: "sap-icon://settings",
                type: "Transparent",
                press: function (oEvent) {
                    var oTarget = oEvent.getSource();
                    
                    var oProps = oVizFrame.getVizProperties() || {};
                    var bLabelsVisible = oProps.plotArea && oProps.plotArea.dataLabel && oProps.plotArea.dataLabel.visible !== undefined 
                        ? oProps.plotArea.dataLabel.visible 
                        : true;

                    new ActionSheet({
                        title: "Opzioni " + sTitolo,
                        buttons: [
                            new Button({ 
                                text: "Istogramma", 
                                icon: "sap-icon://bar-chart", 
                                press: function() { 
                                    oVizFrame.setVizType("stacked_column"); 
                                    fnUpdateFeeds("stacked_column"); 
                                }
                            }),
                            new Button({ 
                                text: "Torta", 
                                icon: "sap-icon://pie-chart", 
                                press: function() { 
                                    oVizFrame.setVizType("pie"); 
                                    fnUpdateFeeds("pie"); 
                                }
                            }),
                            new Button({ 
                                text: bLabelsVisible ? "Nascondi Valori" : "Mostra Valori", 
                                icon: bLabelsVisible ? "sap-icon://hide" : "sap-icon://show", 
                                press: function() { 
                                    oVizFrame.setVizProperties({
                                        plotArea: {
                                            dataLabel: {
                                                visible: !bLabelsVisible
                                            }
                                        }
                                    });
                                }
                            }),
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
            this.byId("listCapitoli").getBinding("items").filter(oE.getParameter("newValue") ? [new Filter("Titolo", FilterOperator.Contains, oE.getParameter("newValue"))] : []); 
        },

        onSelectAllKpi: function () { 
            var oL = this.byId("kpiSelector"); 
            oL.getItems().forEach(function (i) { oL.setSelectedItem(i, true); }); 
            this.onKpiSelectionChange(); 

            var oKpiPanel = this.byId("kpiPanel");
            if (oKpiPanel) {
                oKpiPanel.setExpanded(false);
            }
        },

        onDeselectAllKpi: function () { 
            this.byId("kpiSelector").removeSelections(true); 
            this.onKpiSelectionChange(); 
        },

        onCloseDetail: function () { 
            this.byId("fclBDS").setLayout(sap.f.LayoutType.OneColumn); 
            this.byId("listCapitoli").removeSelections(true); 
        }, 
        
        _openColorDialog: function (oVizFrame) {
            var oDialog;
            var oList = new List({
                mode: "SingleSelectMaster",
                selectionChange: function (oEvent) {
                    var sKey = oEvent.getParameter("listItem").getCustomData()[0].getValue();
                    oVizFrame.setVizProperties({ plotArea: { colorPalette: this._aCustomPalettes[sKey] } });
                    oDialog.close();
                }.bind(this),
                items: [
                    new StandardListItem({ 
                        title: "Technis Blu" 
                    }).addCustomData(new sap.ui.core.CustomData({ key: "k", value: "technis_blu" })),

                    new StandardListItem({ 
                        title: "Natura e Sostenibilità" 
                    }).addCustomData(new sap.ui.core.CustomData({ key: "k", value: "eco_nature" })),
                    
                    new StandardListItem({ 
                        title: "Executive" 
                    }).addCustomData(new sap.ui.core.CustomData({ key: "k", value: "executive" })),
                    
                    new StandardListItem({ 
                        title: "Contrasto Caldo" 
                    }).addCustomData(new sap.ui.core.CustomData({ key: "k", value: "sunset_contrast" }))
                ]
            });

            oDialog = new Dialog({ 
                title: "Seleziona Palette", 
                content: [oList], 
                beginButton: new Button({ 
                    text: "Chiudi", 
                    press: function () { oDialog.close(); } 
                }),
                afterClose: function () {
                    oDialog.destroy();
                }
            });
            oDialog.open();
        },

        // ===================================================================
        // CHIAMATA ODATA E GESTIONE SE16 FRAGMENT
        // ===================================================================
        onCallServizioDet: function (oEvent) {
            if (oEvent && typeof oEvent.stopPropagation === "function") {
                oEvent.stopPropagation();
            }

            var oButton = oEvent.getSource();
            var oCtx = oButton.getBindingContext("modelloSostenibilita");

            if (!oCtx) {
                return;
            }

            var sServizioDet = oCtx.getProperty("ServizioDet");

            if (sServizioDet) {
                var oView = this.getView();
                oView.setBusy(true);

                var sEntitySet = sServizioDet.startsWith("/") ? sServizioDet : "/" + sServizioDet;

                // Passiamo null come secondo parametro per evitare di sovrascrivere "modelloDatiPerformance"
                this._fetchODataData(sEntitySet, null, null, [])
                    .then(function (aData) {
                        MessageToast.show("Dati caricati con successo da " + sServizioDet);
                        console.log("Risposta del servizio " + sServizioDet + ":", aData);

                        if (aData && aData.length > 0) {
                            this.openSe16Dialog(aData, sServizioDet);
                        } else {
                            MessageToast.show("Nessun record disponibile per " + sServizioDet);
                        }
                    }.bind(this))
                    .catch(function (oError) {
                        console.error("Errore durante la chiamata a " + sServizioDet, oError);
                        MessageBox.error("Errore nel recupero dei dati dal servizio " + sServizioDet);
                    })
                    .finally(function () {
                        oView.setBusy(false);
                    });
            } else {
                MessageToast.show("Nessun servizio di dettaglio disponibile per questo elemento.");
            }
        },

        openSe16Dialog: function (aData, sTitle) {
            var oView = this.getView();

            this._aSe16CurrentData = aData || [];

            if (!this._pSe16Dialog) {
                this._pSe16Dialog = Fragment.load({
                    id: oView.getId(),
                    name: "bilanciosostenibilita.bds.fragment.Se16Dialog",
                    controller: this
                }).then(function (oDialog) {
                    oView.addDependent(oDialog);
                    return oDialog;
                });
            }

            this._pSe16Dialog.then(function (oDialog) {
                var oTitle = this.byId("idSe16Title");
                if (oTitle) {
                    oTitle.setText((sTitle || "Dettaglio Dati") + " (" + this._aSe16CurrentData.length + " record)");
                }

                this._buildDynamicTable(this._aSe16CurrentData, sTitle);

                var oSearch = this.byId("idSe16SearchField");
                if (oSearch) {
                    oSearch.setValue("");
                }

                oDialog.open();
            }.bind(this));
        },

        _buildDynamicTable: function (aData, sEntitySetName) {
            var oTable = this.byId("idSe16Table");
            if (!oTable) { return; }

            if (oTable.setFixedLayout) {
                oTable.setFixedLayout(false);
            }

            oTable.destroyColumns();
            oTable.destroyItems();

            // Reset dei filtri dinamici e della ricerca
            this._sSe16SearchQuery = "";
            this._mSe16Filters = {};
            var oFilterBox = this.byId("idSe16FilterBox");
            if (oFilterBox) { oFilterBox.destroyItems(); }
            var oFilterPanel = this.byId("idSe16FilterPanel");
            if (oFilterPanel) { oFilterPanel.setVisible(false); }

            if (!aData || aData.length === 0) {
                return;
            }

            var aNormalizedData = aData.map(function (oRow) {
                var oNewRow = {};
                Object.keys(oRow).forEach(function (sKey) {
                    if (sKey === "__metadata") { return; }
                    var val = oRow[sKey];
                    if (val instanceof Date) {
                        var dd = String(val.getDate()).padStart(2, '0');
                        var mm = String(val.getMonth() + 1).padStart(2, '0');
                        var yyyy = val.getFullYear();
                        oNewRow[sKey] = dd + "/" + mm + "/" + yyyy;
                    } else {
                        oNewRow[sKey] = val !== null && val !== undefined ? String(val) : "";
                    }
                });
                return oNewRow;
            });

            this._aSe16CurrentData = aNormalizedData;
            var aKeys = Object.keys(aNormalizedData[0]);
            this._mSe16ColumnLabels = {};

            var oODataModel = this.getOwnerComponent().getModel("sgiOData");

            var fnGetLabelsFromMetadata = function () {
                var mLabels = {};
                var oTargetEntityType = this._getSe16EntityType(sEntitySetName);

                if (oTargetEntityType && oTargetEntityType.property) {
                    var aProps = Array.isArray(oTargetEntityType.property) ? oTargetEntityType.property : [oTargetEntityType.property];
                    aProps.forEach(function (oProp) {
                        if (oProp.name) {
                            mLabels[oProp.name] = this._getSapExt(oProp, "label") || oProp.name;
                        }
                    }.bind(this));
                }

                return mLabels;
            }.bind(this);

            var fnBuildColumnsAndCells = function () {
                var mMetadataLabels = fnGetLabelsFromMetadata();

                aKeys.forEach(function (sKey) {
                    var sLabelText = mMetadataLabels[sKey] || sKey.toUpperCase();
                    this._mSe16ColumnLabels[sKey] = sLabelText;

                    oTable.addColumn(new Column({
                        width: "auto",
                        header: new Text({
                            text: sLabelText,
                            wrapping: false
                        })
                    }));
                }.bind(this));

                var aCells = aKeys.map(function (sKey) {
                    return new Text({
                        text: "{se16Model>" + sKey + "}",
                        wrapping: false
                    });
                });

                var oJsonModel = new JSONModel({ results: aNormalizedData });
                oTable.setModel(oJsonModel, "se16Model");

                oTable.bindItems({
                    path: "se16Model>/results",
                    template: new ColumnListItem({
                        cells: aCells
                    })
                });

                // Filtri dinamici basati su sap:filterable del metadata
                this._buildSe16Filters(sEntitySetName, aKeys);
            }.bind(this);

            if (oODataModel) {
                oODataModel.metadataLoaded().then(function () {
                    fnBuildColumnsAndCells();
                }).catch(function () {
                    fnBuildColumnsAndCells();
                });
            } else {
                fnBuildColumnsAndCells();
            }
        },

        // ===================================================================
        // FILTRI DINAMICI (da sap:filterable del metadata)
        // ===================================================================

        /** Legge un attributo sap:* di una property, sia in forma diretta che da extensions */
        _getSapExt: function (oProp, sName) {
            var vValue = oProp["sap:" + sName];
            if (vValue === undefined && Array.isArray(oProp.extensions)) {
                var oExt = oProp.extensions.find(function (e) {
                    return e.name === sName && (!e.namespace || e.namespace.indexOf("SAPData") > -1);
                });
                vValue = oExt ? oExt.value : undefined;
            }
            return vValue;
        },

        /** Restituisce l'EntityType (dal metadata del modello sgiOData) dell'EntitySet indicato */
        _getSe16EntityType: function (sEntitySetName) {
            var oODataModel = this.getOwnerComponent().getModel("sgiOData");
            if (!oODataModel || !sEntitySetName) { return null; }

            var oMeta = oODataModel.getServiceMetadata();
            if (!oMeta || !oMeta.dataServices || !oMeta.dataServices.schema) { return null; }

            var sSet = sEntitySetName.startsWith("/") ? sEntitySetName.substring(1) : sEntitySetName;
            var aSchemas = oMeta.dataServices.schema;

            for (var i = 0; i < aSchemas.length; i++) {
                var oSchema = aSchemas[i];
                if (!oSchema.entityContainer) { continue; }

                var aContainers = Array.isArray(oSchema.entityContainer) ? oSchema.entityContainer : [oSchema.entityContainer];
                for (var j = 0; j < aContainers.length; j++) {
                    var aSets = aContainers[j].entitySet || [];
                    var oES = aSets.find(function (es) { return es.name === sSet; });
                    if (oES) {
                        var sTypeName = oES.entityType.split(".").pop();
                        var aTypes = Array.isArray(oSchema.entityType) ? oSchema.entityType : (oSchema.entityType ? [oSchema.entityType] : []);
                        return aTypes.find(function (et) { return et.name === sTypeName; }) || null;
                    }
                }
            }
            return null;
        },

        /** Crea i controlli di filtro per ogni property filtrabile e presente nei dati */
        _buildSe16Filters: function (sEntitySetName, aKeys) {
            var oBox = this.byId("idSe16FilterBox");
            var oPanel = this.byId("idSe16FilterPanel");
            if (!oBox || !oPanel) {
                console.warn("[Se16] idSe16FilterPanel / idSe16FilterBox non trovati: Se16Dialog.fragment.xml non aggiornato o in cache.");
                return;
            }

            oBox.destroyItems();
            this._mSe16Filters = {};

            var oEntityType = this._getSe16EntityType(sEntitySetName);
            if (!oEntityType || !oEntityType.property) {
                console.warn("[Se16] EntityType non trovato nel metadata per l'EntitySet: " + sEntitySetName);
                oPanel.setVisible(false);
                return;
            }

            var aProps = Array.isArray(oEntityType.property) ? oEntityType.property : [oEntityType.property];
            var mLabels = this._mSe16ColumnLabels || {};
            var aNumeric = ["Edm.Decimal", "Edm.Double", "Edm.Single", "Edm.Int16", "Edm.Int32", "Edm.Int64", "Edm.Byte", "Edm.SByte"];
            var aDates = ["Edm.DateTime", "Edm.DateTimeOffset"];
            var fnOnChange = this._applySe16Filters.bind(this);

            aProps.forEach(function (oProp) {
                var sKey = oProp.name;

                // In OData V2 l'assenza di sap:filterable equivale a "true"
                if (aKeys.indexOf(sKey) === -1 || String(this._getSapExt(oProp, "filterable")) === "false") {
                    console.log("[Se16] Filtro escluso:", sKey, "| nei dati:", aKeys.indexOf(sKey) > -1,
                        "| sap:filterable =", this._getSapExt(oProp, "filterable"));
                    return;
                }

                var sType = oProp.type;
                var oControl;
                var sKind;
                var aValues = [];
                console.log("[Se16] Campo", sKey, "| tipo:", sType, "| valori di esempio:",
                    this._getSe16DistinctValues(sKey, false).slice(0, 5));

                if (aDates.indexOf(sType) > -1) {
                    // Date (Edm.DateTime / Edm.DateTimeOffset): campo data con calendario.
                    // I giorni presenti nella lista sono evidenziati nel calendario.
                    sKind = "date";
                    oControl = new DateRangeSelection({
                        width: "100%",
                        displayFormat: "dd/MM/yyyy",
                        change: fnOnChange
                    });
                    var aDateObjs = this._getSe16DistinctDates(sKey);
                    if (aDateObjs.length) {
                        oControl.setMinDate(aDateObjs[0]);
                        oControl.setMaxDate(aDateObjs[aDateObjs.length - 1]);
                        oControl.setInitialFocusedDate(aDateObjs[0]);
                        aDateObjs.forEach(function (d) {
                            oControl.addSpecialDate(new DateTypeRange({ startDate: d, type: "Type01" }));
                        });
                    }
                } else if (sType === "Edm.Boolean") {
                    sKind = "boolean";
                    oControl = new Select({
                        width: "100%",
                        items: [
                            new Item({ key: "", text: "Tutti" }),
                            new Item({ key: "true", text: "Sì" }),
                            new Item({ key: "false", text: "No" })
                        ],
                        change: fnOnChange
                    });
                } else {
                    // Matchcode: suggerimenti + F4 con i valori presenti nella lista
                    sKind = "values";
                    aValues = this._getSe16DistinctValues(sKey, aNumeric.indexOf(sType) > -1);
                    oControl = this._createSe16Matchcode(sKey, mLabels[sKey] || sKey, aValues, fnOnChange);
                }

                this._mSe16Filters[sKey] = { kind: sKind, control: oControl, values: aValues };

                oBox.addItem(new VBox({
                    width: "14rem",
                    items: [
                        new Label({ text: mLabels[sKey] || sKey, labelFor: oControl, wrapping: false }),
                        oControl
                    ]
                }).addStyleClass("sapUiSmallMarginEnd sapUiTinyMarginBottom"));
            }.bind(this));

            console.log("[Se16] Filtri creati per:", Object.keys(this._mSe16Filters));
            oPanel.setVisible(Object.keys(this._mSe16Filters).length > 0);
        },

        /** Trasforma "dd/mm/yyyy", "yyyy-mm-dd" o "yyyymmdd" in Date (null se non valida) */
        _parseSe16Date: function (sValue) {
            var m, y, mo, d;
            sValue = (sValue || "").trim();
            if ((m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(sValue))) { d = +m[1]; mo = +m[2]; y = +m[3]; }
            else if ((m = /^(\d{4})-(\d{2})-(\d{2})/.exec(sValue))) { y = +m[1]; mo = +m[2]; d = +m[3]; }
            else if ((m = /^(\d{4})(\d{2})(\d{2})$/.exec(sValue))) { y = +m[1]; mo = +m[2]; d = +m[3]; }
            else { return null; }
            var oDate = new Date(y, mo - 1, d);
            return (oDate.getFullYear() === y && oDate.getMonth() === mo - 1 && oDate.getDate() === d) ? oDate : null;
        },

        /** Date distinte (oggetti Date, ordinate) presenti nella lista per la colonna */
        _getSe16DistinctDates: function (sKey) {
            var mSeen = {};
            var aDates = [];
            this._getSe16DistinctValues(sKey, false).forEach(function (v) {
                var d = this._parseSe16Date(v);
                if (d && !mSeen[d.getTime()]) { mSeen[d.getTime()] = true; aDates.push(d); }
            }.bind(this));
            return aDates.sort(function (a, b) { return a - b; });
        },

        /** Valori distinti (non vuoti, ordinati) presenti nella lista per la colonna */
        _getSe16DistinctValues: function (sKey, bNumeric) {
            var mSeen = {};
            (this._aSe16CurrentData || []).forEach(function (r) {
                var v = r[sKey];
                if (v !== "" && v !== undefined) { mSeen[v] = true; }
            });
            var aVals = Object.keys(mSeen);
            var bAllNum = bNumeric || aVals.every(function (v) { return v.trim() !== "" && !isNaN(Number(v)); });
            aVals.sort(function (a, b) {
                return bAllNum ? Number(a) - Number(b) : a.localeCompare(b, "it", { sensitivity: "base" });
            });
            return aVals;
        },

        /** MultiInput con suggerimenti (contains), validazione sui soli valori esistenti e F4 */
        _createSe16Matchcode: function (sKey, sLabel, aValues, fnOnChange) {
            var mCanonical = {};
            aValues.forEach(function (v) { mCanonical[v.toUpperCase()] = v; });

            var oMI = new MultiInput({
                width: "100%",
                showValueHelp: true,
                showSuggestion: true,
                startSuggestion: 1,
                suggestionItems: aValues.map(function (v) { return new Item({ key: v, text: v }); }),
                valueHelpRequest: function () { this._openSe16ValueHelp(sKey, sLabel, oMI, fnOnChange); }.bind(this),
                tokenUpdate: function () { setTimeout(fnOnChange, 0); }
            });

            oMI.setFilterFunction(function (sTerm, oItem) {
                return (oItem.getText() || "").toUpperCase().indexOf((sTerm || "").toUpperCase()) > -1;
            });

            // Invio su testo libero: accetta solo valori presenti nella lista
            oMI.addValidator(function (oArgs) {
                var sVal = mCanonical[(oArgs.text || "").trim().toUpperCase()];
                return sVal ? new Token({ key: sVal, text: sVal }) : null;
            });

            return oMI;
        },

        /** F4: lista dei valori presenti con ricerca e selezione multipla */
        _openSe16ValueHelp: function (sKey, sLabel, oMI, fnOnChange) {
            var aValues = this._mSe16Filters[sKey].values || [];
            var mSel = {};
            oMI.getTokens().forEach(function (t) { mSel[t.getKey()] = true; });

            console.log("[Se16] F4", sKey, "- valori disponibili:", aValues.length);

            var oModel = new JSONModel(aValues.map(function (v) {
                return { text: v, selected: !!mSel[v] };
            }));

            var oList = new List({
                mode: "MultiSelect",
                includeItemInSelection: true,
                growing: true,
                growingThreshold: 100,
                noDataText: "Nessun valore presente nella lista"
            });
            oList.setModel(oModel);
            oList.bindItems({
                path: "/",
                template: new StandardListItem({ title: "{text}", selected: "{selected}" })
            });

            var oSearch = new SearchField({
                width: "100%",
                liveChange: function (oEvt) {
                    var sVal = oEvt.getParameter("newValue") || "";
                    oList.getBinding("items").filter(sVal ? [new Filter("text", FilterOperator.Contains, sVal)] : []);
                }
            });

            var oDlg = new Dialog({
                title: sLabel,
                contentWidth: "28rem",
                contentHeight: "30rem",
                subHeader: new Toolbar({ content: [oSearch] }),
                content: [oList],
                beginButton: new Button({
                    text: "OK",
                    type: "Emphasized",
                    press: function () {
                        var aSel = oModel.getData().filter(function (o) { return o.selected; });
                        oMI.setTokens(aSel.map(function (o) { return new Token({ key: o.text, text: o.text }); }));
                        oDlg.close();
                        fnOnChange();
                    }
                }),
                endButton: new Button({ text: "Annulla", press: function () { oDlg.close(); } }),
                afterClose: function () { oDlg.destroy(); }
            });
            this.getView().addDependent(oDlg);
            oDlg.open();
        },

        /** Costruisce il Filter per un singolo campo, oppure null se il campo è vuoto */
        _getSe16FieldFilter: function (sKey, oDesc) {
            var oCtrl = oDesc.control;

            switch (oDesc.kind) {
                case "values": {
                    var aTokens = oCtrl.getTokens();
                    if (!aTokens.length) { return null; }
                    return new Filter({
                        filters: aTokens.map(function (t) { return new Filter(sKey, FilterOperator.EQ, t.getKey()); }),
                        and: false
                    });
                }
                case "boolean": {
                    var sBool = oCtrl.getSelectedKey();
                    return sBool ? new Filter(sKey, FilterOperator.EQ, sBool) : null;
                }
                case "date": {
                    var dFrom = oCtrl.getDateValue();
                    var dTo = oCtrl.getSecondDateValue() || dFrom;
                    if (!dFrom) { return null; }
                    var oFrom = new Date(dFrom.getFullYear(), dFrom.getMonth(), dFrom.getDate());
                    var oTo = new Date(dTo.getFullYear(), dTo.getMonth(), dTo.getDate());
                    return new Filter({
                        path: sKey,
                        test: function (v) {
                            var d = this._parseSe16Date(v);
                            return !!d && d >= oFrom && d <= oTo;
                        }.bind(this)
                    });
                }
            }
            return null;
        },

        /** Applica insieme ricerca globale (OR tra i campi) e filtri per campo (AND) */
        _applySe16Filters: function () {
            var oTable = this.byId("idSe16Table");
            var oBinding = oTable && oTable.getBinding("items");
            if (!oBinding) { return; }

            var aAll = [];

            var sQuery = this._sSe16SearchQuery;
            var aData = this._aSe16CurrentData;
            if (sQuery && aData && aData.length > 0) {
                var aSearch = Object.keys(aData[0]).filter(function (k) { return k !== "__metadata"; })
                    .map(function (sKey) { return new Filter(sKey, FilterOperator.Contains, sQuery); });
                aAll.push(new Filter({ filters: aSearch, and: false }));
            }

            var mFilters = this._mSe16Filters || {};
            Object.keys(mFilters).forEach(function (sKey) {
                var oFilter = this._getSe16FieldFilter(sKey, mFilters[sKey]);
                if (oFilter) { aAll.push(oFilter); }
            }.bind(this));

            // Un unico filtro AND evita che UI5 faccia OR tra filtri sulla stessa property
            oBinding.filter(aAll.length ? [new Filter({ filters: aAll, and: true })] : []);
        },

        onSe16ResetFilters: function () {
            var mFilters = this._mSe16Filters || {};
            Object.keys(mFilters).forEach(function (sKey) {
                var oDesc = mFilters[sKey];
                if (oDesc.kind === "boolean") {
                    oDesc.control.setSelectedKey("");
                } else if (oDesc.kind === "values") {
                    oDesc.control.removeAllTokens();
                    oDesc.control.setValue("");
                } else {
                    oDesc.control.setValue("");
                }
            });
            this._applySe16Filters();
        },

        onSe16Search: function (oEvent) {
            this._sSe16SearchQuery = oEvent.getParameter("query") || oEvent.getParameter("newValue") || "";
            this._applySe16Filters();
        },

        onSe16ExportExcel: function () {
            var aData = this._aSe16CurrentData;
            if (!aData || aData.length === 0) {
                MessageToast.show("Nessun dato da esportare.");
                return;
            }

            var aKeys = Object.keys(aData[0]).filter(function (k) { return k !== "__metadata"; });
            var mLabels = this._mSe16ColumnLabels || {};

            var aColumns = aKeys.map(function (sKey) {
                return {
                    label: mLabels[sKey] || sKey.toUpperCase(),
                    property: sKey,
                    type: "string"
                };
            });

            var oSettings = {
                workbook: { columns: aColumns },
                dataSource: aData,
                fileName: "Estrazione_Dati.xlsx"
            };

            var oSheet = new Spreadsheet(oSettings);
            oSheet.build().finally(function () {
                oSheet.destroy();
            });
        },

        onCloseSe16Dialog: function () {
            if (this._pSe16Dialog) {
                this._pSe16Dialog.then(function (oDialog) {
                    oDialog.close();
                });
            }
        }
    });
});