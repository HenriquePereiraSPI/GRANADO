/* Atualiza TEXT_TRANSLATION (LanguageID 1033): Short, Medium e Extended = "description"
   da planilha Carga_Inicial_Item_Prod.xlsx. Produtos: 10 */
SET NOCOUNT ON;

IF OBJECT_ID('tempdb..#Desc') IS NOT NULL DROP TABLE #Desc;
CREATE TABLE #Desc (
    ProductNo   NVARCHAR(100)  COLLATE DATABASE_DEFAULT NOT NULL PRIMARY KEY,
    Description NVARCHAR(4000) COLLATE DATABASE_DEFAULT NOT NULL
);

INSERT INTO #Desc (ProductNo, Description) VALUES
(N'17896512941357', N'SACOLA GRANADO KRAFT 2018 G'),
(N'E176', N'ALGODAO BRUTO'),
(N'E1958', N'APLICADOR VAGINAL'),
(N'E1202', N'BANDEJA POLVILHO 200 GR'),
(N'E1213', N'BANDEJA POLVILHO 100 GRS'),
(N'E1051', N'BATOQUE'),
(N'E919', N'BATOQUE NATURAL 15 MM'),
(N'E921', N'BATOQUE PARA POTE 30 GR.'),
(N'E922', N'BATOQUE PARA POTE 60 GR.'),
(N'E1194', N'BATOQUE PF 15 MM');

SET NOCOUNT OFF;

UPDATE tl
SET tl.Short    = d.Description,
    tl.Medium   = d.Description,
    tl.Extended = d.Description
FROM TEXT_TRANSLATION tl
JOIN PRODUCT p ON p.TextID = tl.TextID
JOIN #Desc d   ON d.ProductNo = p.ProductNo
WHERE tl.LanguageID = '1033';

DROP TABLE #Desc;
