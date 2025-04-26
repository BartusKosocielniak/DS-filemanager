//const
//dokoncz
const express = require('express')
const app = express()
const PORT = 3000
const path = require('path')
const fs = require('fs')
const hbs = require('express-handlebars')
const formidable = require('formidable')
const SVG_IMAGE = ['css', 'html', 'jpg', 'png', 'text']
app.use(
	express.urlencoded({
		extended: true,
	})
)
app.use(express.static('static'))

app.set('views', path.join(__dirname, 'views')) // ustalamy katalog views
app.engine('hbs', hbs({
    defaultLayout: 'main.hbs' ,
    helpers: {         
        getFileExtension: function (filename) {
			if (SVG_IMAGE.includes(filename.split('.').pop())) 
			return filename.split('.').pop();
			else
			return 'new-file'
        },

    }
}));
app.set('view engine', 'hbs') // określenie nazwy silnika szablonów
app.get('/', function (req, res) {
	res.redirect('/filemanager')
})
//do cz 2 mopzna dpdac po kolei do linku i na podstawie tego wyswietlac genialne


app.get('/filemanager', function (req, res) {
	const dirPath = path.join(__dirname, 'files')

	fs.readdir(dirPath, (err, files) => {
		if (err) {
			console.error(err)
			return res.status(500).send('Błąd serwera')
		}

		const isDirectory = []
		const noDirectory = []

		if (files.length === 0) {
			return res.render('filemanager.hbs', {
				folders: isDirectory,
				files: noDirectory,
			})
		}

		let completed = 0

		files.forEach(file => {
			fs.lstat(path.join(dirPath, file), (err, stats) => {
				if (err) {
					console.error(err)
					return res.status(500).send('Błąd serwera')
				}

				if (stats.isDirectory()) {
					isDirectory.push(file)
				} else {
					noDirectory.push(file)
				}
				completed++
				if(completed==files.length){
					const context = {
						folders: isDirectory,
						files: noDirectory,
					}
					console.log(context)
					res.render('filemanager.hbs', context)
				}
			})

		})
	})

})


app.post('/addFolder', (req, res) => {
    const basePath = path.join(__dirname, 'files');
    const baseName = req.body.name;
    let folderName = baseName;
    let folderPath = path.join(basePath, folderName);
    let counter = 1;


    while (fs.existsSync(folderPath)) {
        folderName = `${baseName}(${counter})`;
        folderPath = path.join(basePath, folderName);
        counter++;
    }

    fs.mkdir(folderPath, err => {
        if (err) throw err;
    });

    res.redirect('/filemanager');
});
app.get('/deleteFolder', (req, res) => {
	const filepath = path.join(__dirname, 'files', req.query.name)
	console.log(filepath)
	if (fs.existsSync(filepath)) {
		fs.rmdir(filepath, err => {
			if (err) throw err
			console.log('nie ma ')
		})
	}
	res.redirect('/filemanager')
})
app.get('/deleteFile', (req, res) => {
	const filepath = path.join(__dirname, 'files', req.query.name)
	console.log(filepath)
	fs.unlink(filepath, err => {
		if (err) throw err
		console.log('czas 1: ' + new Date().getMilliseconds())
	})
	res.redirect('/filemanager')
})
app.post('/uploadFiles', (req, res) => {
    const uploadDir = path.join(__dirname, 'files');

    let form = new formidable.IncomingForm();
    form.uploadDir = uploadDir;
    form.keepExtensions = true;
    form.multiples = true;

    form.on('fileBegin', (field, file) => {
        let originalName = file.name;
        let filePath = path.join(uploadDir, originalName);

        if (fs.existsSync(filePath)) {

            const ext = path.extname(originalName); // np. .jpg
            const nameWithoutExt = path.basename(originalName, ext); // nazwa
            let counter = 1;


            while (fs.existsSync(path.join(uploadDir, `${nameWithoutExt}(${counter})${ext}`))) {
                counter++;
            }


            file.path = path.join(uploadDir, `${nameWithoutExt}(${counter})${ext}`);
        } else {

            file.path = filePath;
        }
    });

    form.parse(req, function (err, fields, files) {
        if (err) {
            console.error("Błąd podczas uploadu:", err);
            return res.status(500).json({ error: "Błąd podczas uploadu pliku." });
        }
        console.log("Przesłane pola:", fields);
        console.log("Przesłane pliki:", files);
        res.redirect("/filemanager");
    });
});
app.post('/addFile', (req, res) => {
    const basePath = path.join(__dirname, 'files');
    const baseName = req.body.name;

    const ext = path.extname(baseName); 
    const nameWithoutExt = path.basename(baseName, ext);

    let fileName = baseName;
    let filePath = path.join(basePath, fileName);
    let counter = 1;


    while (fs.existsSync(filePath)) {
        fileName = `${nameWithoutExt}(${counter})${ext}`;
        filePath = path.join(basePath, fileName);
        counter++;
    }

    fs.writeFile(filePath, 'nic :)', err => {
        if (err) throw err;
        console.log('Plik zapisany:', fileName);
    });

    res.redirect('/filemanager');
});

// //to zawsze na końcu
// app.listen(PORT, function () {
// 	console.log('start serwera na porcie ' + PORT)
// })
// const PORT = 3000;
app.listen(PORT, '0.0.0.0', () => {
	console.log(`Serwer działa na porcie ${PORT}`);
});
