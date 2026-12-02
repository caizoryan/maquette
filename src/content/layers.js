// The ten API layers from the Maquette landing copy, buildings first: what each is, the drawing that
// will illustrate it, and a sample request and response.
export const layers = [
  {
    id: "buildings",
    title: "Buildings",
    description: "A footprint for every building. Walls, roofs and parts wherever a city has published them.",
    drawing: "one building in detail",
    docs: {
      label: "Buildings in the docs",
      href: "#docs-buildings"
    },
    request: {
      title: "POST /maquette/v1/builds",
      format: "JSON",
      code: "{\n  \"outline\": { ... },\n  \"layers\": {\n    \"buildings\": {\n      \"max_lod\": \"2.2\"\n    }\n  }\n}"
    },
    response: {
      title: "GET cdn.flatwriter.com/maquette/builds/{build}/{name}.city.json",
      format: "JSON",
      code: "{\n  \"type\": \"Building\",\n  \"attributes\": {\n    \"+sources\": [\n      {\n        \"source\": \"maquette-roofer-buildings\",\n        \"record\": \"460845\",\n        \"observed\": \"2023-05-11\"\n      }\n    ],\n    \"measuredHeight\": 13.8,\n    \"height\": 13.38,\n    \"+buildingIds\": [\"814792b8-8958-4c39-b824-93cd36803fbc\"],\n    \"roofType\": \"slanted\"\n  }\n}"
    }
  },
  {
    id: "terrain",
    title: "Terrain",
    description: "The shape of the ground, from the finest elevation data published for your site.",
    drawing: "the terrain alone, its mesh visible",
    docs: {
      label: "Terrain in the docs",
      href: "#docs-terrain"
    },
    request: {
      title: "POST /maquette/v1/builds",
      format: "JSON",
      code: "{\n  \"outline\": { ... },\n  \"layers\": {\n    \"terrain\": {\n      \"max_error\": 0.1\n    }\n  }\n}"
    },
    response: {
      title: "GET cdn.flatwriter.com/maquette/builds/{build}/{name}.city.json",
      format: "JSON",
      code: "{\n  \"type\": \"TINRelief\",\n  \"attributes\": {\n    \"+sources\": [\n      {\n        \"source\": \"canada-hrdem-1m\",\n        \"observed\": \"2026-05-26\"\n      }\n    ]\n  }\n}"
    }
  },
  {
    id: "land_use",
    title: "Land use",
    description: "The same ground, split into what it is used for: parks, plazas, parking, water, fields.",
    drawing: "the terrain split into polygons by use",
    docs: {
      label: "Land use in the docs",
      href: "#docs-land_use"
    },
    request: {
      title: "POST /maquette/v1/builds",
      format: "JSON",
      code: "{\n  \"outline\": { ... },\n  \"layers\": {\n    \"land_use\": {\n      \"max_error\": 0.1\n    }\n  }\n}"
    },
    response: {
      title: "GET cdn.flatwriter.com/maquette/builds/{build}/{name}.city.json",
      format: "JSON",
      code: "{\n  \"type\": \"TransportSquare\",\n  \"attributes\": {\n    \"+sources\": [\n      {\n        \"source\": \"toronto-topographic-mapping-sidewalks\",\n        \"observed\": \"2021-01-01\"\n      }\n    ],\n    \"class\": \"pedestrian\",\n    \"+subclass\": \"sidewalk\"\n  }\n}"
    }
  },
  {
    id: "trees",
    title: "Trees",
    description: "Every tree a city has surveyed, each a model of its own species and size. Forest canopy where no city has counted them.",
    drawing: "city trees and a forest canopy",
    docs: {
      label: "Trees in the docs",
      href: "#docs-trees"
    },
    request: {
      title: "POST /maquette/v1/builds",
      format: "JSON",
      code: "{\n  \"outline\": { ... },\n  \"layers\": {\n    \"trees\": true,\n    \"canopy\": true\n  },\n  \"formats\": {\n    \"glb\": {\n      \"tree_lod\": 1\n    }\n  }\n}"
    },
    response: {
      title: "GET cdn.flatwriter.com/maquette/builds/{build}/{name}.city.json",
      format: "JSON",
      code: "{\n  \"type\": \"SolitaryVegetationObject\",\n  \"attributes\": {\n    \"+sources\": [\n      {\n        \"source\": \"toronto-street-tree-data\",\n        \"record\": \"TO91382\",\n        \"observed\": \"2026-06-04\"\n      }\n    ],\n    \"name\": \"Linden\",\n    \"species\": \"Tilia\",\n    \"trunkDiameter\": 0.5\n  }\n}"
    }
  },
  {
    id: "roads",
    title: "Roads",
    description: "Streets, sidewalks and squares, with what you need to draw them.",
    drawing: "streets and sidewalks",
    docs: {
      label: "Roads in the docs",
      href: "#docs-roads"
    },
    request: {
      title: "POST /maquette/v1/builds",
      format: "JSON",
      code: "{\n  \"outline\": { ... },\n  \"layers\": {\n    \"roads\": true\n  }\n}"
    },
    response: {
      title: "GET cdn.flatwriter.com/maquette/builds/{build}/{name}.city.json",
      format: "JSON",
      code: "{\n  \"type\": \"Road\",\n  \"attributes\": {\n    \"+sources\": [\n      {\n        \"source\": \"world-overture-roads\",\n        \"record\": \"c6c217f4-c6f4-443d-9b66-877d2238d3b3\",\n        \"observed\": \"2026-09-23\"\n      }\n    ],\n    \"class\": \"service\",\n    \"+subclass\": \"alley\",\n    \"name\": \"Orphanage Mews\",\n    \"+surfaceMaterial\": \"paved\"\n  }\n}"
    }
  },
  {
    id: "rails",
    title: "Rails",
    description: "Railways, subways and tram lines.",
    drawing: "rail lines",
    docs: {
      label: "Rails in the docs",
      href: "#docs-rails"
    },
    request: {
      title: "POST /maquette/v1/builds",
      format: "JSON",
      code: "{\n  \"outline\": { ... },\n  \"layers\": {\n    \"rails\": true\n  }\n}"
    },
    response: {
      title: "GET cdn.flatwriter.com/maquette/builds/{build}/{name}.city.json",
      format: "JSON",
      code: "{\n  \"type\": \"Railway\",\n  \"attributes\": {\n    \"+sources\": [\n      {\n        \"source\": \"world-overture-rails\",\n        \"record\": \"64a7fd20-eb7f-4b47-8bd2-4385a605acb2\",\n        \"observed\": \"2026-09-23\"\n      }\n    ],\n    \"class\": \"tram\"\n  }\n}"
    }
  },
  {
    id: "watercourses",
    title: "Watercourses",
    description: "Rivers, streams and canals, each as its line with its name.",
    drawing: "a river through the site",
    docs: {
      label: "Watercourses in the docs",
      href: "#docs-watercourses"
    },
    request: {
      title: "POST /maquette/v1/builds",
      format: "JSON",
      code: "{\n  \"outline\": { ... },\n  \"layers\": {\n    \"watercourses\": true\n  }\n}"
    },
    response: {
      title: "GET cdn.flatwriter.com/maquette/builds/{build}/{name}.city.json",
      format: "JSON",
      code: "{\n  \"type\": \"Waterway\",\n  \"attributes\": {\n    \"+sources\": [\n      {\n        \"source\": \"world-overture-watercourses\",\n        \"record\": \"f0c16d19-84e5-31d1-9e34-8acf2de991da\",\n        \"observed\": \"2026-09-23\"\n      }\n    ],\n    \"class\": \"river\",\n    \"name\": \"Don River\"\n  }\n}"
    }
  },
  {
    id: "furniture",
    title: "Furniture",
    description: "Lamps, hydrants, benches, bike racks and signs, each placed at the size and turn of the real one.",
    drawing: "benches, lamps and bike racks",
    docs: {
      label: "Furniture in the docs",
      href: "#docs-furniture"
    },
    request: {
      title: "POST /maquette/v1/builds",
      format: "JSON",
      code: "{\n  \"outline\": { ... },\n  \"layers\": {\n    \"furniture\": true\n  }\n}"
    },
    response: {
      title: "GET cdn.flatwriter.com/maquette/builds/{build}/{name}.city.json",
      format: "JSON",
      code: "{\n  \"type\": \"CityFurniture\",\n  \"attributes\": {\n    \"+sources\": [\n      {\n        \"source\": \"world-overture-furniture\",\n        \"record\": \"7f2e4ef1-8670-330a-9578-5d7e402d0877\",\n        \"observed\": \"2026-09-23\"\n      }\n    ],\n    \"class\": \"pedestrian\",\n    \"+subclass\": \"artwork\",\n    \"name\": \"Large Two Forms\"\n  }\n}"
    }
  },
  {
    id: "barriers",
    title: "Barriers",
    description: "Fences, walls and bollards.",
    drawing: "fences, walls and bollards",
    docs: {
      label: "Barriers in the docs",
      href: "#docs-barriers"
    },
    request: {
      title: "POST /maquette/v1/builds",
      format: "JSON",
      code: "{\n  \"outline\": { ... },\n  \"layers\": {\n    \"barriers\": true\n  }\n}"
    },
    response: {
      title: "GET cdn.flatwriter.com/maquette/builds/{build}/{name}.city.json",
      format: "JSON",
      code: "{\n  \"type\": \"CityFurniture\",\n  \"attributes\": {\n    \"+sources\": [\n      {\n        \"source\": \"world-overture-barriers\",\n        \"record\": \"09f3eb4e-c77d-3e07-b229-4c36ccf2f09c\",\n        \"observed\": \"2026-09-23\"\n      }\n    ],\n    \"class\": \"fence\",\n    \"+fenceType\": \"metal\"\n  }\n}"
    }
  },
  {
    id: "infrastructure",
    title: "Infrastructure",
    description: "Bridges, piers and towers.",
    drawing: "a bridge",
    docs: {
      label: "Infrastructure in the docs",
      href: "#docs-infrastructure"
    },
    request: {
      title: "POST /maquette/v1/builds",
      format: "JSON",
      code: "{\n  \"outline\": { ... },\n  \"layers\": {\n    \"infrastructure\": true\n  }\n}"
    },
    response: {
      title: "GET cdn.flatwriter.com/maquette/builds/{build}/{name}.city.json",
      format: "JSON",
      code: "{\n  \"type\": \"OtherConstruction\",\n  \"attributes\": {\n    \"+sources\": [\n      {\n        \"source\": \"world-overture-infrastructure\",\n        \"record\": \"152470f3-1474-3ef4-b1b8-05f6d18ba3f4\",\n        \"observed\": \"2026-09-23\"\n      }\n    ],\n    \"class\": \"transit\",\n    \"+subclass\": \"parking\"\n  }\n}"
    }
  },
  {
    id: "imagery",
    title: "Imagery",
    description: "The aerial photo of the site, laid on the ground.",
    drawing: "the ground with the aerial photo on it",
    docs: {
      label: "Imagery in the docs",
      href: "#docs-imagery"
    },
    request: {
      title: "POST /maquette/v1/builds",
      format: "JSON",
      code: "{\n  \"outline\": { ... },\n  \"layers\": {\n    \"land_use\": true,\n    \"imagery\": true\n  }\n}"
    },
    response: {
      title: "GET cdn.flatwriter.com/maquette/builds/{build}/{name}.city.json",
      format: "JSON",
      code: "{\n  \"appearance\": {\n    \"textures\": [\n      {\n        \"type\": \"JPG\",\n        \"image\": \"orthophoto_EPSG-2958_630419.52_4832936.80_630831.68_4833389.12.jpg\"\n      }\n    ]\n  }\n}"
    }
  },
  {
    id: "point_cloud",
    title: "Point cloud",
    description: "The lidar survey, as points.",
    drawing: "a lidar point cloud",
    docs: {
      label: "Point cloud in the docs",
      href: "#docs-point_cloud"
    },
    request: {
      title: "POST /maquette/v1/builds",
      format: "JSON",
      code: "{\n  \"outline\": { ... },\n  \"layers\": {\n    \"point_cloud\": true\n  }\n}"
    },
    response: {
      title: "GET /v1/builds/{id}",
      format: "JSON",
      code: "{\n  \"files\": {\n    \"laz\": {\n      \"href\": \"https://files.flatwriter.com/maquette/builds/2026-11-05-141203z-mqt_3f9c2e1a7b4d6085/maquette-2026-11-05-141203z-point-cloud.laz\",\n      \"type\": \"application/vnd.laszip\"\n    }\n  }\n}"
    }
  }
];

export default layers;
