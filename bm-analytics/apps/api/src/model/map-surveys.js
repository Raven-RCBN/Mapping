export function createMapSurveyModels(model,Schema,index){
 const scoped={_id:String,estateId:{type:String,required:true,index:true},blockCode:{type:String,required:true,index:true}};
 const MapSurveyGroup=model('MappingMapSurveyGroup',{...scoped,groupKind:{type:String,enum:['imagery_source_group','management_block'],required:true},boundaryStatus:String,sourceFileId:String,assetId:String,crs:String,gridWidthPx:Number,gridHeightPx:Number,pixelSizeXm:Number,pixelSizeYm:Number,encodedGridCmX:Number,encodedGridCmY:Number,extent:[Number],metadataTimestamp:String,acquisitionDate:{type:String,default:null},vectorLayerCount:Number,storedZoomLevels:[Number],tileCount:Number,imageryFootprintHa:Number,footprintMethod:String,surveyedAreaHa:{type:Number,default:null},palmCount:{type:Number,default:null},notes:String});
 index(MapSurveyGroup,{estateId:1,blockCode:1},{unique:true});
 const MapSourceFile=model('MappingMapSourceFile',{...scoped,surveyGroupId:String,filename:String,format:String,filePath:String,bytes:Number,sha256:String,metadataOnly:Boolean,archiveMemberName:String,metadata:Schema.Types.Mixed,notes:String});
 index(MapSourceFile,{estateId:1,blockCode:1,_id:1});
 const BlockObservation=model('MappingBlockObservation',{...scoped,category:{type:String,enum:['imagery_review','canopy_condition','missing_palms','pest','disease','roads','drainage','facilities','land_use'],required:true},observation:{type:String,required:true},status:{type:String,enum:['unverified','suspected','confirmed','resolved'],required:true},observedAt:{type:String,default:null},reviewedAt:String,sourceFileId:String,measurement:{type:Number,default:null},unit:String,latitude:{type:Number,default:null},longitude:{type:Number,default:null},verifiedBy:String,verificationEvidence:String,updatedBy:String,revision:{type:Number,default:0},history:[Schema.Types.Mixed]});
 index(BlockObservation,{estateId:1,blockCode:1,category:1,_id:1});
 return {MapSurveyGroup,MapSourceFile,BlockObservation};
}
