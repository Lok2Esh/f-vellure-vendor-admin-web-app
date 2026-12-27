import { expect, test } from "@playwright/test";

test("admin catalogue: backend entries, responsive gallery, draft editor and filters", async ({page,request}) => {
  await page.setViewportSize({width: 1280,height:900});
  await page.goto("/local-marketplace");
  await page.getByRole("button",{name:"Open admin workspace"}).click();
  await page.getByRole("button",{name:"Catalogue management"}).click();
  await expect(page.getByRole("heading",{name:"Themes & styles",exact:true})).toBeVisible();
  const cards=page.locator(".catalogue-style-card");
  await expect(cards.first()).toBeVisible({timeout:15000});
  const titles=await cards.locator("h3").allTextContents();
  expect(titles.length).toBeGreaterThan(0);
  const name=titles[0];
  await expect(cards.first().locator("img")).toHaveCount(4);
  await expect(cards.first().locator(".catalogue-style-associations .v-badge").first()).toBeVisible();
  await page.getByRole("button",{name:"Add theme",exact:true}).click();
  await expect(page.getByRole("dialog",{name:"Add theme"})).toBeVisible();
  await expect(page.getByRole("group",{name:"Relevant celebrations"}).getByRole("checkbox").first()).toBeVisible();
  await expect(page.getByRole("group",{name:"Relevant celebrations"}).getByRole("checkbox").first()).not.toBeChecked();
  await expect(page.getByLabel("Photo 4",{exact:true})).toBeVisible();
  await expect(page.getByLabel("Headline 4",{exact:true})).toBeEmpty();
  await expect(page.getByLabel("Detail 4",{exact:true})).toBeEmpty();
  await page.getByRole("button",{name:"Cancel",exact:true}).click();
  await page.getByRole("button",{name:"Edit "+name,exact:true}).click();
  await expect(page.getByRole("dialog",{name:"Edit theme"})).toBeVisible();
  await expect(page.getByLabel("Name",{exact:true})).toHaveValue(name);
  await expect(page.getByLabel("Headline 1",{exact:true})).not.toHaveValue("");
  await expect(page.getByLabel("Detail 1",{exact:true})).not.toHaveValue("");
  await expect(cards.first().locator("figcaption")).toHaveCount(4);
  await page.getByLabel("Name",{exact:true}).fill("Unsaved preview only");
  await page.getByRole("button",{name:"Cancel",exact:true}).click();
  await expect(page.getByRole("heading",{name,exact:true})).toBeVisible();
  await page.getByRole("button",{name:"Cities Supported event locations",exact:false}).click();
  await expect(page.locator(".catalogue-table tbody tr").first()).toBeVisible();
  await page.getByRole("textbox",{name:"Search cities"}).fill("NoMatchingCityTest");
  await expect(page.getByRole("heading",{name:"No matching entries"})).toBeVisible();
  await page.getByRole("textbox",{name:"Search cities"}).clear();
  await page.getByRole("button",{name:"Add city",exact:true}).click();
  await expect(page.getByRole("dialog",{name:"Add city"})).toBeVisible();
  await expect(page.getByLabel("City",{exact:true})).toBeEmpty();
  await page.getByRole("button",{name:"Cancel",exact:true}).click();
  await page.getByRole("button",{name:"Services Planning services",exact:false}).click();
  await expect(page.locator(".catalogue-table tbody tr").first()).toBeVisible();
  await page.getByRole("button",{name:"Add service",exact:true}).click();
  await expect(page.getByText("New planner entries are saved as inactive")).toBeVisible();
  await page.getByRole("button",{name:"Cancel",exact:true}).click();
  await page.getByRole("button",{name:"Themes & styles Visual stories",exact:false}).click();
  await page.setViewportSize({width:390,height:844});
  await expect(page.locator(".catalogue-style-card").first()).toBeVisible();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
  const forbidden=await request.get("/api/admin/catalog/styles");
  expect(forbidden.status()).toBe(401);
});


test("catalogue CRUD controls send the expected requests without changing live data", async ({page}) => {
  const cities = [{id:"seed-city",city:"Fixture City",state:"Fixture State",active:true}];
  const calls:string[]=[];
  await page.route("http://127.0.0.1:4100/api/admin/catalog/**",async route=>{
    const req=route.request();const method=req.method(); const path=new URL(req.url()).pathname.split("/");const resource=path[4],id=path[5];
    const headers={"Access-Control-Allow-Origin":"http://127.0.0.1:3001","Access-Control-Allow-Headers":"authorization,content-type,accept","Access-Control-Allow-Methods":"GET,POST,PATCH,DELETE,OPTIONS","Content-Type":"application/json"};
    let data:unknown=[];
    if(method==="OPTIONS"){await route.fulfill({status:204,headers});return;}
    if(resource==="cities"){
      if(method==="GET")data=cities;
      else if(method==="POST"){calls.push(method);const input=req.postDataJSON();const row={...input,id:"fixture-added"};cities.push(row);data=row;}
      else {calls.push(method);const row=cities.find(entry=>entry.id===id)!;if(method==="DELETE")row.active=false;else Object.assign(row,req.postDataJSON());data=row;}
    }
    await route.fulfill({status:200,headers,body:JSON.stringify({data})});
  });
  await page.goto("/local-marketplace");
  await page.getByRole("button",{name:"Open admin workspace"}).click();
  await page.getByRole("button",{name:"Catalogue management"}).click();
  await page.getByRole("button",{name:"Cities Supported event locations",exact:false}).click();
  await expect(page.getByText("Fixture City",{exact:true})).toBeVisible();
  await page.getByRole("button",{name:"Add city",exact:true}).click();
  await page.getByLabel("City",{exact:true}).fill("Fixture Added");
  await page.getByLabel("State",{exact:true}).fill("Fixture State");
  await page.getByRole("button",{name:"Save city",exact:false}).click();
  await expect(page.getByText("Fixture Added",{exact:true})).toBeVisible();
  await page.getByRole("button",{name:"Edit Fixture Added",exact:true}).click();
  await page.getByLabel("City",{exact:true}).fill("Fixture Edited");
  await page.getByRole("button",{name:"Save city",exact:false}).click();
  await expect(page.getByText("Fixture Edited",{exact:true})).toBeVisible();
  await page.getByRole("button",{name:"Deactivate Fixture Edited",exact:true}).click();
  await page.getByRole("button",{name:"Confirm deactivation",exact:true}).click();
  await expect(page.getByRole("button",{name:"Reactivate Fixture Edited",exact:true})).toBeVisible();
  await page.getByRole("button",{name:"Reactivate Fixture Edited",exact:true}).click();
  await page.getByRole("button",{name:"Confirm reactivation",exact:true}).click();
  await expect(page.getByRole("button",{name:"Deactivate Fixture Edited",exact:true})).toBeVisible();
  expect(calls).toEqual(["POST","PATCH","DELETE","PATCH"]);
});


test("style associations and per-image headline/detail remain independently editable in an isolated fixture", async ({page}) => {
  const celebrations=[{id:"fixture-wedding",name:"Fixture wedding",group:"Fixture",active:true},{id:"fixture-birthday",name:"Fixture birthday",group:"Fixture",active:true},{id:"fixture-archived",name:"Fixture archived",group:"Fixture",active:false}];
  const style={id:"fixture-style",name:"Fixture theme",description:"Example theme",details:["Highlight"],categoryIds:["fixture-wedding","fixture-archived"],
    imageUrl:"/api/photos/photo1.jpg",images:Array.from({length:4},(_,i)=>({url:"/api/photos/photo"+(i+1)+".jpg",title:"Headline "+(i+1),caption:"Supporting detail "+(i+1)})),active:true};
  const patches:Record<string,unknown>[]=[];
  await page.route("http://127.0.0.1:4100/api/admin/catalog/**",async route=>{
    const req=route.request();const method=req.method(); const resource=new URL(req.url()).pathname.split("/")[4];
    const headers={"Access-Control-Allow-Origin":"http://127.0.0.1:3001","Access-Control-Allow-Headers":"authorization,content-type,accept","Access-Control-Allow-Methods":"GET,POST,PATCH,DELETE,OPTIONS","Content-Type":"application/json"};
    if(method==="OPTIONS"){await route.fulfill({status:204,headers});return;}
    let data:unknown=[];
    if(resource==="celebrations"&&method==="GET")data=celebrations;
    if(resource==="styles"){
      if(method==="GET")data=[style];
      else if(method==="PATCH"){const input=req.postDataJSON();patches.push(input);Object.assign(style,input);data=style;}
    }
    await route.fulfill({status:200,headers,body:JSON.stringify({data})});
  });
  await page.goto("/local-marketplace?view=catalogue");
  await page.getByRole("button",{name:"Open admin workspace"}).click();
  await expect(page.getByRole("heading",{name:"Fixture theme",exact:true})).toBeVisible();
  await page.getByRole("button",{name:"Edit Fixture theme",exact:true}).click();
  await expect(page.getByRole("checkbox",{name:"Fixture wedding"})).toBeChecked();
  await expect(page.getByRole("checkbox",{name:"Fixture archived"})).toHaveCount(0);
  await expect(page.getByRole("button",{name:"Remove inactive association fixture-archived"})).toBeVisible();
  await page.getByRole("checkbox",{name:"Fixture birthday"}).check();
  await page.getByLabel("Headline 1",{exact:true}).fill("A separate new title");
  await page.getByLabel("Detail 1",{exact:true}).fill("A longer independent description");
  await page.getByRole("button",{name:"Save theme",exact:false}).click();
  await expect(page.locator(".catalogue-card-photo figcaption").first()).toHaveText("A separate new title");
  expect(patches[0].images).toEqual(expect.arrayContaining([{url:"/api/photos/photo1.jpg",title:"A separate new title",caption:"A longer independent description"}]));
  expect(patches[0].categoryIds).toEqual(expect.arrayContaining(["fixture-wedding","fixture-birthday","fixture-archived"]));
  await expect(page.locator(".catalogue-style-associations").getByText("Fixture birthday",{exact:true})).toBeVisible();
  await page.getByRole("button",{name:"Edit Fixture theme",exact:true}).click();
  await page.getByRole("textbox",{name:"Description",exact:true}).fill("Metadata only");
  await page.getByRole("button",{name:"Save theme",exact:false}).click();
  await expect(page.getByText("Metadata only",{exact:true})).toBeVisible();
  expect(patches[1]).not.toHaveProperty("images");
  expect(patches[1]).not.toHaveProperty("categoryIds");
});
