sap.ui.define([
    "sap/ui/core/mvc/Controller",
    "sap/ui/model/json/JSONModel",
    "sap/m/MessageBox"
], (Controller, JSONModel, MessageBox) => {
    "use strict";

    return Controller.extend("zbreeder.controller.Main", {
        onInit: function () {


            var sLocalModel = {
                Plant: "",
                Process: "",
                Description: ""
            };

            this.getOwnerComponent().getModel("localModel").setProperty("/", sLocalModel);
            this.getOwnerComponent().getModel("localModel").setProperty("/PrdOrderButtons", false);
            this.getOwnerComponent().getModel("doc").setProperty("/results", []);
            this.getOwnerComponent().getModel("planning").setProperty("/results", []);
            this.getOwnerComponent().getModel("operations").setProperty("/results", []);

        },

        onRowSelectionChange: function (oEvent) {
            if (this.byId("itemtable1") !== undefined
                && this.byId("itemtable1").getSelectedItems().length > 0) {
                this.getOwnerComponent().getModel("localModel").setProperty("/PrdOrderButtons", true);
            }
            else {
                this.getOwnerComponent().getModel("localModel").setProperty("/PrdOrderButtons", false);
            }
        },
        ongo: function (oEvent) {
            this.getOwnerComponent().getModel("planning").setProperty("/results", []);
            this.getOwnerComponent().getModel("operations").setProperty("/results", []);
            var slocal = this.getView().getModel("localModel").getData();
            if (slocal.Process === "") {
                MessageBox.error("Please enter process");
            } else {
                var aInitialFilters = [];
                aInitialFilters.push(new sap.ui.model.Filter("Brepro", sap.ui.model.FilterOperator.EQ, slocal.Process));
                aInitialFilters.push(new sap.ui.model.Filter("Werks", sap.ui.model.FilterOperator.EQ, slocal.Plant));
                this.onReadOData("/BREDEFSet", aInitialFilters, "doc").then((oresponse) => {

                });
            }
        },

        onOpenDialog: function () {

            var oView = this.getView();

            if (!this.oDialog) {
                this.oDialog = sap.ui.xmlfragment(
                    oView.getId(),
                    "zbreeder.fragment.Planning",
                    this
                );

                oView.addDependent(this.oDialog);
            } 
            this.oDialog.open();
        },

        onCloseDialog: function () {
            this.getOwnerComponent().getModel("docRow").setProperty("/", []);
            this.oDialog.close();
        },  


        onOpenProductionVersions: function () {

            var oView = this.getView();

            if (!this.oDialogVersion) {
                this.oDialogVersion = sap.ui.xmlfragment(
                    oView.getId(),
                    "zbreeder.fragment.Version",
                    this
                );

                oView.addDependent(this.oDialogVersion);
            }

            var slocal = this.getView().getModel("localModel").getData();
            var odoc = this.getOwnerComponent().getModel("docRow").getData();
            var aInitialFilters = [];
            aInitialFilters.push(new sap.ui.model.Filter("Matnr", sap.ui.model.FilterOperator.EQ, odoc.Hmatnr));
            aInitialFilters.push(new sap.ui.model.Filter("Werks", sap.ui.model.FilterOperator.EQ, slocal.Plant));
            this.onReadOData("/PRODVERSet", aInitialFilters, "ProductionVersions").then((oresponse) => {

            });
            this.oDialogVersion.open();
        },

        onProductionVersionCancel: function () {
            this.getOwnerComponent().getModel("ProductionVersions").setProperty("/results", []);
            this.oDialogVersion.close();
        },
        onconfirmProductionVersion: function (oEvent) {
            
            var oTable = this.byId("productionVersionTable");
            var oSelectedItem = oTable.getSelectedItem();
            if (!oSelectedItem) {
                sap.m.MessageToast.show("Please select a Production Version");
                return;
            }

            var oSelectedData = oSelectedItem.getBindingContext("ProductionVersions").getObject();
            var sProductionVersion = oSelectedData.Verid;
            // Set selected value in input field
            this.getView().getModel("docRow").setProperty(
                "/Verid",
                sProductionVersion
            );
            this.getView().getModel("docRow").setProperty(
                "/Text1",
                oSelectedData.Text1
            );

            this.oDialogVersion.close();
        },
        onconfirmPlanning: function (oEvent) {
            var olocal = this.getOwnerComponent().getModel("localModel").getData();
            var odoc = this.getOwnerComponent().getModel("docRow").getData();
            var opayload = {};
            opayload.Verid = odoc.Verid,
                opayload.Aufnr = "",
                opayload.Sttxt = "CRT",
                opayload.Werks = olocal.Plant,
                opayload.Auart = odoc.Auart,
                opayload.Ktext = olocal.Process,
                opayload.Brepro = "",
                opayload.Matnr = odoc.Hmatnr,
                opayload.Gamng = odoc.Gamng,
                opayload.Gmein = odoc.Gmein,
                opayload.Gstrp = odoc.Gstrp,//\/Date(1789516800000)\/,
                opayload.Gltrp = odoc.Gltrp,// "\/Date(1794268800000)\/
                opayload.Cycle = odoc.Cycle,
                opayload.Charg = odoc.Charg;
                this.oDialog.setBusy(true)
                
                this.postPlanning(opayload,"",this.oDialog).then((smsg) => {
                    var omsg = smsg.split("-");
                    if (omsg[0] === "E") { 
                        sap.m.MessageBox.error(omsg[1], {
                            title: "Error",
                            actions: [
                                sap.m.MessageBox.Action.OK
                            ],
                            emphasizedAction: sap.m.MessageBox.Action.OK,
                            onClose: function () {
                                this.oDialog.setBusy(false);
                            }.bind(this)
                        });
                    }
                    else if (omsg[0] === "S") {
                         sap.m.MessageBox.success(omsg[1], {
                            title: "Success",
                            actions: [
                                sap.m.MessageBox.Action.OK
                            ],
                            emphasizedAction: sap.m.MessageBox.Action.OK,
                            onClose: function () {
                                this.oDialog.setBusy(false);
                                this.oDialog.close();
                            }.bind(this)
                        });
                    }
                    
                });
            
        },

        onCreate: function (oEvent) {
            var olocal = this.getOwnerComponent().getModel("localModel").getData();
            var oTable = this.byId("itemtable");
            var aSelectedItems = oTable.getSelectedItems();
            var opayload = {};
            if (aSelectedItems.length === 0) {
                sap.m.MessageToast.show("Please select at least one row.");
                return;
            }
            if (olocal.Process !== "CLN") {
                delete aSelectedItems[0].getBindingContext("doc").getObject().__metadata;
                this.getOwnerComponent().getModel("docRow").setProperty("/", aSelectedItems[0].getBindingContext("doc").getObject());
                this.onOpenDialog();
            }
            else {
                aSelectedItems.forEach(function (oItem) {
                    var odoc = oItem.getBindingContext("doc").getObject();
                    opayload.Verid = odoc.Verid,
                        opayload.Aufnr = "",
                        opayload.Sttxt = "CRT",
                        opayload.Werks = olocal.Plant,
                        opayload.Auart = odoc.Auart,
                        opayload.Ktext = "Breeder Cleaning",
                        opayload.Brepro = "",
                        opayload.Matnr = odoc.Hmatnr,
                        // opayload.Matxt = odoc.,
                        opayload.Gamng = odoc.Gamng,
                        opayload.Gmein = odoc.Gmein,
                        opayload.Gstrp = odoc.Gstrp,//\/Date(1789516800000)\/,
                        opayload.Gltrp = odoc.Gltrp// "\/Date(1794268800000)\/
                });
                if (opayload !== "") {
                    this.getView().setBusy(true);
                    this.postPlanning(opayload);
                }

            }
        },

        postPlanning: function (opayload,sstatus,diag) {
            debugger;
            return new Promise((resolve, reject) => {
            var sstatus = sstatus;
            this.getView().getModel().create("/BREORDSet", opayload, {
                success: function (oData, res) {
                    debugger;
                    this.getView().setBusy(false);
                    // this.getOwnerComponent().getModel("docRow").setProperty("/", []);
                    if (res.headers["sap-message"] !== undefined &&
                        JSON.parse(res.headers["sap-message"]).message !== "") {
                        if (diag !== undefined) {
                            resolve("E-" + (JSON.parse(res.headers["sap-message"]).message));
                        } else {
                            if (JSON.parse(res.headers["sap-message"]).message.indexOf("is released") !== -1) {
                                MessageBox.success(JSON.parse(res.headers["sap-message"]).message);
                            } else {
                                MessageBox.error(JSON.parse(res.headers["sap-message"]).message);
                            }
                            resolve();
                        }
                    }
                    
                    // this.getModel("planning").setProperty("/results", oarr);
                    // this.getOwnerComponent().getModel("operations").setProperty("/results",[]);
                    
                    debugger;
                    if(sstatus !== undefined && sstatus !== "" && sstatus !== null){
                        MessageBox.success("Released Successfully");
                        resolve();
                    }else{
                        if (oData.Aufnr !== "") {
                            var oarrplanning = this.getView().getModel("planning").getProperty("/results");
                            oarrplanning.push(oData);
                            this.getView().getModel("planning").setProperty("/results", oarrplanning);
                            this.getView().getModel("planning").refresh(true);
                            resolve("S-" + oData.Aufnr + " created successfully");
                            if (diag !== undefined) {
                                diag.close();
                            }
                        }
                    }
                }.bind(this),
                error: function (oError) {
                    this.getView().setBusy(false);
                    var oMsg = JSON.parse(oError.responseText);
                        MessageBox.error(oMsg.error.message.value);
                    reject();
                }.bind(this)
            });
        });
        },
        ongetOperations: function () {
            var oTable = this.byId("itemtable1");
            var aSelectedItems = oTable.getSelectedItems();

            if (aSelectedItems.length === 0) {
                sap.m.MessageToast.show("Please select one Production Order");
                return;
            }

            var oPlanning = aSelectedItems[0].getBindingContext("planning").getObject();
            var sAufnr = oPlanning.Aufnr;
            var ofilter = [];
            ofilter.push(new sap.ui.model.Filter("Aufnr", sap.ui.model.FilterOperator.EQ, sAufnr));

            this.onReadOData("/BREOPRSet", ofilter, "operations").then((oresponse) => {
                if (oresponse.length === 0) {
                    sap.m.MessageToast.show("No Orders found");
                    return;
                }
            });
        },
        onOperations: function () {

            var oTable = this.byId("itemtable1");
            var aSelectedItems = oTable.getSelectedItems();

            if (aSelectedItems.length === 0) {
                sap.m.MessageToast.show("Please select one Production Order");
                return;
            }

            var oPlanning = aSelectedItems[0]
                .getBindingContext("planning")
                .getObject();

            console.log(oPlanning);

            var opayload = {
                Aufnr: oPlanning.Aufnr


            };

            console.log(opayload);

            this.getView().getModel().create("/BREOPRSet", opayload, {

                success: function (oData, response) {

                    console.log("SUCCESS");

                    console.log(oData);

                    console.log(response);

                }.bind(this),

                error: function (oError) {

                    console.log("ERROR");

                    console.log(oError);

                }.bind(this)


            });
            console.log(oPlanning);

        },

        onRelease: function () {
            var olocal = this.getOwnerComponent().getModel("localModel").getData();
            var oTable = this.byId("itemtable1");
            var aSelectedItems = oTable.getSelectedItems();
            var opayload = {};
            if (aSelectedItems.length === 0) {
                sap.m.MessageToast.show("Please select at least one row.");
                return;
            }
            // if (olocal.Process !== "CLN") {
            //     delete aSelectedItems[0].getBindingContext("doc").getObject().__metadata;
            //     this.getOwnerComponent().getModel("docRow").setProperty("/", aSelectedItems[0].getBindingContext("doc").getObject());
            //     this.onOpenDialog();
            // }
            // else {
            aSelectedItems.forEach(function (oItem) {
                var odoc = oItem.getBindingContext("planning").getObject();
                    opayload.Verid = odoc.Verid,
                    opayload.Aufnr = odoc.Aufnr,
                    opayload.Sttxt = "REL",
                    opayload.Werks = olocal.Plant,
                    opayload.Auart = odoc.Auart,
                    opayload.Ktext = "Breeder Cleaning",
                    opayload.Brepro = "",
                    opayload.Matnr = odoc.Hmatnr,
                    opayload.Matxt = odoc.Matxt,
                    opayload.Gamng = odoc.Gamng,
                    opayload.Gmein = odoc.Gmein,
                    opayload.Gstrp = odoc.Gstrp,//\/Date(1789516800000)\/,
                    opayload.Gltrp = odoc.Gltrp// "\/Date(1794268800000)\/
            });
            if (opayload !== "") {
                this.getView().setBusy(true);
                this.postPlanning(opayload,"REL");
            }

            // }
            // var oTable = this.byId("itemtable1");
            // var aSelectedItems = oTable.getSelectedItems();

            // if (aSelectedItems.length === 0) {
            //     sap.m.MessageToast.show("Please select one Production Order");
            //     return;
            // }

            // var oPlanning = aSelectedItems[0]
            //     .getBindingContext("planning")
            //     .getObject();

            // console.log(oPlanning);

            // var opayload = {
            //     Aufnr: oPlanning.Aufnr

            // };

            // console.log(opayload);

            // this.getView().getModel().create("/BREOPRSet", opayload, {

            //     success: function (oData, response) {

            //         console.log("SUCCESS");
            //         console.log(oData);

            //         sap.m.MessageToast.show("Released Successfully");

            //     }.bind(this),

            //     error: function (oError) {

            //         console.log("ERROR");
            //         console.log(oError);

            //     }.bind(this)

            // });

        },

        onGetOrders: function (oEvent) {
            var oTable = this.byId("itemtable");
            var aSelectedItems = oTable.getSelectedItems();
            var ofilter = [];
            if (aSelectedItems.length === 0) {
                sap.m.MessageToast.show("Please select at least one row.");
                return;
            }

            aSelectedItems.forEach(function (oItem) {
                var odoc = oItem.getBindingContext("doc").getObject();
                ofilter.push(new sap.ui.model.Filter("Matnr", sap.ui.model.FilterOperator.EQ, odoc.Hmatnr));
                ofilter.push(new sap.ui.model.Filter("Auart", sap.ui.model.FilterOperator.EQ, odoc.Auart));
                ofilter.push(new sap.ui.model.Filter("Brepro", sap.ui.model.FilterOperator.EQ, odoc.Brepro));
                ofilter.push(new sap.ui.model.Filter("Verid", sap.ui.model.FilterOperator.EQ, odoc.Verid));
                // ofilter.push(new sap.ui.model.Filter("Gstrp", sap.ui.model.FilterOperator.EQ, odoc.Gstrp));
                // ofilter.push(new sap.ui.model.Filter("Gltrp", sap.ui.model.FilterOperator.EQ, odoc.Gltrp));
                // ofilter.push(new sap.ui.model.Filter("Matnr", sap.ui.model.FilterOperator.EQ, odoc.Hmatnr));
            });
            if (ofilter.length > 0) {
                this.onReadOData("/BREORDSet", ofilter, "planning").then((oresponse) => {
                    if (oresponse.length === 0) {
                        sap.m.MessageToast.show("No Orders found");
                        return;
                    }
                });
            }
        },
        onTabSelect: function (oEvent) {

            var sKey = oEvent.getParameter("key");

            switch (sKey) {

                case "ALL":
                    // Show all records
                    break;

                case "OPEN":
                    // Show open records
                    break;

                case "COMPLETED":
                    // Show completed records
                    break;

                case "CANCELLED":
                    // Show cancelled records
                    break;
            }
        },
        onValueHelpRequest: function (oEvent) {
            var oInput = oEvent.getSource();
            var sBindingPath = oInput.getBindingPath("value");
            var sFieldName = sBindingPath.substring(1);

            // Fully updated F4 Mapping based on Excel Search Helps
            var oF4Mapping = {
                "Plant": { set: "/PlantsSet", key: "Werks", returnproperty: "Name1" },
                "Process": { set: "/BreprocSet", key: "Brepro", returnproperty: "Typname" }

            };

            var oConfig = oF4Mapping[sFieldName];
            if (!oConfig) {
                sap.m.MessageToast.show("Value help not mapped for field: " + sFieldName);
                return;
            }

            var oModel = this.getOwnerComponent().getModel();
            var oMetaModel = oModel.getMetaModel();

            // Briefly show a busy indicator on the input field while building the table
            oInput.setBusy(true);

            oMetaModel.loaded().then(function () {
                oInput.setBusy(false);

                // 1. Fetch metadata for this specific backend Entity Set
                var sEntitySetName = oConfig.set.substring(1);
                var oEntitySet = oMetaModel.getODataEntitySet(sEntitySetName);
                if (!oEntitySet) {
                    sap.m.MessageToast.show("No backend metadata found for " + sEntitySetName);
                    return;
                }

                var oEntityType = oMetaModel.getODataEntityType(oEntitySet.entityType);
                var aColumns = [];
                var aCells = [];

                // 2. Dynamically create a Column and Cell for EVERY field Pravalika sends!
                oEntityType.property.forEach(function (oProp) {
                    // Uses the sap:label from ABAP if available, otherwise uses the raw property name
                    var sLabel = oProp["sap:label"] || oProp.name;
                    aColumns.push(new sap.m.Column({
                        header: new sap.m.Label({ text: sLabel })
                    }));
                    aCells.push(new sap.m.Text({ text: "{" + oProp.name + "}" }));
                });

                // 3. Create the robust Table Dialog
                var oTableSelectDialog = new sap.m.TableSelectDialog({
                    title: "Select " + sFieldName,
                    columns: aColumns,
                    search: function (oEvt) {
                        var sValue = oEvt.getParameter("value");
                        var oBinding = oEvt.getSource().getBinding("items");

                        // If search is cleared, remove all filters to show all data
                        if (!sValue) {
                            oBinding.filter([]);
                            return;
                        }

                        var aFilters = [];

                        // Dynamically build a "Contains" filter for EVERY String column
                        oEntityType.property.forEach(function (oProp) {
                            if (oProp.type === "Edm.String") {
                                aFilters.push(new sap.ui.model.Filter({
                                    path: oProp.name,
                                    operator: sap.ui.model.FilterOperator.Contains,
                                    value1: sValue
                                }));
                            }
                        });

                        // Combine all column filters with an "OR" condition
                        var oCombinedFilter = new sap.ui.model.Filter({
                            filters: aFilters,
                            and: false
                        });

                        oBinding.filter([oCombinedFilter]);
                    },
                    // --------------------------------

                    confirm: function (oEvt) {

                        var oSelectedItem = oEvt.getParameter("selectedItem");

                        if (oSelectedItem) {

                            var oObject = oSelectedItem.getBindingContext().getObject();
                            var sSelectedValue = oObject[oConfig.key];
                            var sSelectedValuedesc = oObject[oConfig.returnproperty];
                            this.getView().getModel("localModel").setProperty(sBindingPath, sSelectedValue);
                            this.getView().getModel("localModel").setProperty(sBindingPath + "Desc", sSelectedValuedesc);
                        }

                    }.bind(this)
                });

                oTableSelectDialog.setModel(oModel);

                var oTemplate = new sap.m.ColumnListItem({
                    cells: aCells
                });

                oTableSelectDialog.bindAggregation("items", {
                    path: oConfig.set,
                    template: oTemplate
                });

                this.getView().addDependent(oTableSelectDialog);
                oTableSelectDialog.open();

            }.bind(this)).catch(function () {
                oInput.setBusy(false);
                sap.m.MessageToast.show("Failed to load OData metadata.");
            });
        },

        onValueHelpRequest_plant: function (oEvent) {
            //huzail
            this.onReadOData("/PlantsSet", null, "plant").then((oresponse) => {
            });
            var oInput = oEvent.getSource();
            var sBindingPath = oInput.getBindingPath("value");
            var sFieldName = sBindingPath.substring(1);

            var oF4Mapping = {
                "Plant": { set: "/PlantsSet", key: "Werks", returnproperty: "Name1" },
                "Process": { set: "/BreprocSet", key: "Brepro", returnproperty: "Typname" }

            };
            var oConfig = oF4Mapping[sFieldName];
            this._oDialog = new sap.m.TableSelectDialog({
                title: "Select Item",

                search: function (oEvent) {

                    var sValue = oEvent.getParameter("value");

                    var oBinding = oEvent.getSource().getBinding("items");

                    var aFilters = [];

                    if (sValue) {
                        aFilters.push(new sap.ui.model.Filter({
                            filters: [
                                new sap.ui.model.Filter(
                                    "Werks",
                                    sap.ui.model.FilterOperator.Contains,
                                    sValue
                                ),
                                new sap.ui.model.Filter(
                                    "Name1",
                                    sap.ui.model.FilterOperator.Contains,
                                    sValue
                                )
                            ],
                            and: false
                        }));
                    }

                    oBinding.filter(aFilters);
                },

                columns: [
                    new sap.m.Column({
                        header: new sap.m.Text({ text: "Plant" })
                    }),
                    new sap.m.Column({
                        header: new sap.m.Text({ text: "Name" })
                    })
                ],

                items: {
                    path: "plant>/results",
                    template: new sap.m.ColumnListItem({
                        cells: [
                            new sap.m.Text({ text: "{plant>Werks}" }),
                            new sap.m.Text({ text: "{plant>Name1}" })
                        ]
                    })
                },
                confirm: function (oEvt) {

                    var oSelectedItem = oEvt.getParameter("selectedItem");

                    if (oSelectedItem) {

                        var oObject = oSelectedItem.getBindingContext("plant").getObject();
                        var sSelectedValue = oObject[oConfig.key];
                        var sSelectedValuedesc = oObject[oConfig.returnproperty];
                        this.getView().getModel("localModel").setProperty(sBindingPath, sSelectedValue);
                        this.getView().getModel("localModel").setProperty(sBindingPath + "Desc", sSelectedValuedesc);
                    }
                    this.getOwnerComponent().getModel("doc").setProperty("/results", []);
                    this.getOwnerComponent().getModel("planning").setProperty("/results", []);
                    this.getOwnerComponent().getModel("operations").setProperty("/results", []);

                }.bind(this)
            });

            this.getView().addDependent(this._oDialog);
            this._oDialog.open();
        },

        onReadOData: function (sPath, oFilters, smodel) {
            var sPath = sPath;
            var oFilters = oFilters;

            return new Promise(function (resolve, reject) {
                var oModel = this.getOwnerComponent().getModel();
                oModel.read(sPath, {
                    filters: oFilters || [],
                    // urlParameters: {
                    //     "$expand": sexpand
                    // },
                    success: function (oData) {
                        this.getModel(smodel).setProperty("/results", oData.results);
                        resolve(oData.results);
                    }.bind(this),
                    error: function (oError) {
                        var oMsg = JSON.parse(oError.responseText);
                        resolve("E-" + oMsg.error.message.value);
                    }.bind(this)
                });
            }.bind(this));
        },
        getModel: function (e) {
            return this.getView().getModel(e)
        },
        setModel: function (e, t) {
            return this.getView().setModel(e, t)
        },
        showBusy: function (bBusy) {
            if (bBusy) {
                sap.ui.core.BusyIndicator.show(0);
            } else {
                sap.ui.core.BusyIndicator.hide();
            }
        },
        getText: function (sProperty, aArgs) {
            if (!this._oResourceBundle) {
                this._oResourceBundle = this.getModel("i18n").getResourceBundle();
            }
            return this._oResourceBundle.getText(sProperty, aArgs);
        },

        getResourceBundle: function (sText) {
            return this.getOwnerComponent().getModel("i18n").getResourceBundle()
        },

        
        onOpenCycle: function () {

            var oView = this.getView();

            if (!this.oDialogCycle) {
                this.oDialogCycle = sap.ui.xmlfragment(
                    oView.getId(),
                    "zbreeder.fragment.Cycle",
                    this
                );

                oView.addDependent(this.oDialogCycle);
            }

            var slocal = this.getView().getModel("localModel").getData();
            var odoc = this.getOwnerComponent().getModel("docRow").getData();
            var aInitialFilters = [];
            aInitialFilters.push(new sap.ui.model.Filter("Prodef", sap.ui.model.FilterOperator.EQ, "BRE"));
            aInitialFilters.push(new sap.ui.model.Filter("Werks", sap.ui.model.FilterOperator.EQ, slocal.Plant));
            this.onReadOData("/CYCLESet", aInitialFilters, "Cycles").then((oresponse) => {

            });
            this.oDialogCycle.open();
        },

        onCycleCancel: function () {
            this.getOwnerComponent().getModel("Cycles").setProperty("/results", []);
            this.oDialogCycle.close();
        },
        onconfirmCycle: function (oEvent) {
            
            var oTable = this.byId("CycleTable");
            var oSelectedItem = oTable.getSelectedItem();
            if (!oSelectedItem) {
                sap.m.MessageToast.show("Please select a Cycle");
                return;
            }

            var oSelectedData = oSelectedItem.getBindingContext("Cycles").getObject();
            var sCycle = oSelectedData.Cycle;
            // Set selected value in input field
            this.getView().getModel("docRow").setProperty(
                "/Cycle",
                sCycle
            );
            // this.getView().getModel("docRow").setProperty(
            //     "/Text1",
            //     oSelectedData.Text1
            // );

            this.oDialogCycle.close();
        },

    });
});