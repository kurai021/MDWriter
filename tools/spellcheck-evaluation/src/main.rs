use std::{
    collections::BTreeMap,
    env,
    error::Error,
    fs,
    io,
    mem,
    path::Path,
};

fn is_combining_mark(ch: char) -> bool {
    matches!(
        ch as u32,
        0x0300..=0x036F
            | 0x1AB0..=0x1AFF
            | 0x1DC0..=0x1DFF
            | 0x20D0..=0x20FF
            | 0xFE20..=0xFE2F
    )
}

fn is_word_letter(ch: char) -> bool {
    ch.is_alphabetic() || is_combining_mark(ch)
}

fn is_joiner(ch: char) -> bool {
    matches!(ch, '\'' | '’' | '-')
}

fn tokenize(text: &str) -> Vec<String> {
    let chars: Vec<char> = text.chars().collect();
    let mut words = Vec::new();
    let mut current = String::new();

    for (index, ch) in chars.iter().copied().enumerate() {
        if is_word_letter(ch) {
            current.push(ch);
            continue;
        }

        let next_is_letter = chars
            .get(index + 1)
            .copied()
            .is_some_and(is_word_letter);

        if is_joiner(ch) && !current.is_empty() && next_is_letter {
            current.push(ch);
            continue;
        }

        if !current.is_empty() {
            words.push(mem::take(&mut current));
        }
    }

    if !current.is_empty() {
        words.push(current);
    }

    words
}

fn main() -> Result<(), Box<dyn Error>> {
    let args: Vec<String> = env::args().skip(1).collect();
    if args.len() < 3 {
        return Err(io::Error::new(
            io::ErrorKind::InvalidInput,
            "usage: spellbook-dictionary-evaluation <dictionary.aff> <dictionary.dic> <sample.txt> [sample.txt ...]",
        )
        .into());
    }

    let aff = fs::read_to_string(&args[0])?;
    let dic = fs::read_to_string(&args[1])?;
    let dictionary = spellbook::Dictionary::new(&aff, &dic).map_err(|error| {
        io::Error::new(
            io::ErrorKind::InvalidData,
            format!("Spellbook could not parse the Hunspell dictionary: {error:?}"),
        )
    })?;

    for sample in &args[2..] {
        let path = Path::new(sample);
        let content = fs::read_to_string(path)?;
        let tokens = tokenize(&content);
        let mut flagged = BTreeMap::<String, usize>::new();

        for token in &tokens {
            if !dictionary.check(token) {
                *flagged.entry(token.to_lowercase()).or_default() += 1;
            }
        }

        let flagged_occurrences: usize = flagged.values().sum();
        println!(
            "SAMPLE\t{}\twords={}\tflagged_occurrences={}\tunique_flagged={}",
            path.display(),
            tokens.len(),
            flagged_occurrences,
            flagged.len()
        );

        for (word, count) in flagged {
            println!("FLAGGED\t{word}\t{count}");
        }
    }

    Ok(())
}
